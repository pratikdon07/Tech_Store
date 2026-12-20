<?php
// Receives the checkout form (POST), validates it on the server,
// and saves customer, order and order items using prepared statements.
require __DIR__ . '/config.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    json_out(405, ['error' => 'Method not allowed.']);
}

$name    = trim($_POST['name'] ?? '');
$email   = trim($_POST['email'] ?? '');
$phone   = trim($_POST['phone'] ?? '');
$address = trim($_POST['address'] ?? '');
$cart    = json_decode($_POST['cart'] ?? '[]', true);

// ---- Server-side validation (never trust the browser) ----
$errors = [];
if (strlen($name) < 2 || strlen($name) > 100)  $errors[] = 'Enter a valid name.';
if (!filter_var($email, FILTER_VALIDATE_EMAIL))       $errors[] = 'Enter a valid email address.';
if (!preg_match('/^[0-9+\-\s]{7,15}$/', $phone))      $errors[] = 'Enter a valid phone number.';
if (strlen($address) < 5 || strlen($address) > 255) $errors[] = 'Enter a delivery address.';
if (!is_array($cart) || count($cart) === 0)           $errors[] = 'Your cart is empty.';
if ($errors) {
    json_out(400, ['error' => implode(' ', $errors)]);
}

try {
    $pdo = db();
    $pdo->beginTransaction();

    $total = 0.0;
    $lines = [];
    $find  = $pdo->prepare('SELECT price, stock FROM products WHERE product_id = ? FOR UPDATE');

    foreach ($cart as $line) {
        $id  = (int)($line['id']  ?? 0);
        $qty = (int)($line['qty'] ?? 0);
        if ($id < 1 || $qty < 1 || $qty > 10) {
            throw new InvalidArgumentException('Invalid cart item.');
        }
        $find->execute([$id]);
        $p = $find->fetch();
        if (!$p) {
            throw new InvalidArgumentException('A product in your cart no longer exists.');
        }
        if ((int)$p['stock'] < $qty) {
            throw new InvalidArgumentException('Not enough stock for one of the items.');
        }
        // Price always comes from the database, not from the browser.
        $total   += $p['price'] * $qty;
        $lines[]  = [$id, $qty, $p['price']];
    }

    $pdo->prepare('INSERT INTO customers (name, email, phone, address) VALUES (?,?,?,?)')
        ->execute([$name, $email, $phone, $address]);
    $customerId = (int)$pdo->lastInsertId();

    $pdo->prepare('INSERT INTO orders (customer_id, total) VALUES (?, ?)')
        ->execute([$customerId, $total]);
    $orderId = (int)$pdo->lastInsertId();

    $addItem = $pdo->prepare('INSERT INTO order_items (order_id, product_id, quantity, unit_price) VALUES (?,?,?,?)');
    $dropStk = $pdo->prepare('UPDATE products SET stock = stock - ? WHERE product_id = ?');
    foreach ($lines as [$id, $qty, $price]) {
        $addItem->execute([$orderId, $id, $qty, $price]);
        $dropStk->execute([$qty, $id]);
    }

    $pdo->commit();
    json_out(200, ['ok' => true, 'order_id' => $orderId, 'total' => round($total, 2)]);

} catch (InvalidArgumentException $e) {
    if (isset($pdo) && $pdo->inTransaction()) $pdo->rollBack();
    json_out(400, ['error' => $e->getMessage()]);
} catch (Throwable $e) {
    if (isset($pdo) && $pdo->inTransaction()) $pdo->rollBack();
    json_out(500, ['error' => 'Could not place the order. Please try again.']);
}
