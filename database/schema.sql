-- TechStore database schema (MySQL / MariaDB, works with XAMPP)
CREATE DATABASE IF NOT EXISTS techstore CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE techstore;

CREATE TABLE IF NOT EXISTS products (
    product_id  INT AUTO_INCREMENT PRIMARY KEY,
    name        VARCHAR(120)  NOT NULL,
    description TEXT,
    price       DECIMAL(10,2) NOT NULL,
    image_path  VARCHAR(255),
    stock       INT NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS customers (
    customer_id INT AUTO_INCREMENT PRIMARY KEY,
    name        VARCHAR(100) NOT NULL,
    email       VARCHAR(120) NOT NULL,
    phone       VARCHAR(20)  NOT NULL,
    address     VARCHAR(255) NOT NULL
);

CREATE TABLE IF NOT EXISTS orders (
    order_id    INT AUTO_INCREMENT PRIMARY KEY,
    customer_id INT NOT NULL,
    created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    status      ENUM('Pending','Confirmed','Delivered','Cancelled') NOT NULL DEFAULT 'Pending',
    total       DECIMAL(10,2) NOT NULL,
    FOREIGN KEY (customer_id) REFERENCES customers(customer_id)
);

CREATE TABLE IF NOT EXISTS order_items (
    item_id    INT AUTO_INCREMENT PRIMARY KEY,
    order_id   INT NOT NULL,
    product_id INT NOT NULL,
    quantity   INT NOT NULL,
    unit_price DECIMAL(10,2) NOT NULL,
    FOREIGN KEY (order_id)   REFERENCES orders(order_id),
    FOREIGN KEY (product_id) REFERENCES products(product_id)
);

INSERT INTO products (name, description, price, image_path, stock) VALUES
('MacBook Air 13-inch (M5 Chip)', 'Thin and light 13-inch laptop with the M5 chip.', 1099.00, 'm4.jpeg', 10),
('MacBook Air 15-inch (M5 Chip)', 'Larger 15-inch display laptop with the M5 chip.', 1299.00, 'm42.jpeg', 10);
