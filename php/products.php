<?php
// Returns all products as JSON: GET php/products.php
require __DIR__ . '/config.php';

try {
    $rows = db()->query(
        'SELECT product_id AS id, name, description, price, image_path AS image, stock
         FROM products ORDER BY product_id'
    )->fetchAll();
    foreach ($rows as &$r) { $r['price'] = (float)$r['price']; }
    json_out(200, ['products' => $rows]);
} catch (Throwable $e) {
    json_out(500, ['error' => 'Could not load products.']);
}
