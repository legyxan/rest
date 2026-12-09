-- Restaurant project database
-- MySQL 8.0+ / InnoDB / utf8mb4
-- Fresh installation: mysql -u root -p < database.sql
-- This script creates the schema and safe demo data. It does not drop existing tables.

CREATE DATABASE IF NOT EXISTS restaurant_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE restaurant_db;

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

CREATE TABLE IF NOT EXISTS staff (
  staff_id INT NOT NULL AUTO_INCREMENT,
  full_name VARCHAR(255) NOT NULL,
  role VARCHAR(50) NOT NULL,
  login VARCHAR(50) NOT NULL,
  password VARCHAR(255) NOT NULL,
  PRIMARY KEY (staff_id),
  UNIQUE KEY uq_staff_login (login)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS restaurant_tables (
  table_id INT NOT NULL AUTO_INCREMENT,
  table_number INT NOT NULL,
  capacity INT NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'free',
  PRIMARY KEY (table_id),
  UNIQUE KEY uq_restaurant_tables_number (table_number)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS clients (
  client_id INT NOT NULL AUTO_INCREMENT,
  account_staff_id INT NULL,
  full_name VARCHAR(255) NOT NULL,
  phone VARCHAR(20) NULL,
  email VARCHAR(100) NULL,
  loyalty_points INT NOT NULL DEFAULT 0,
  registration_date TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (client_id),
  UNIQUE KEY uq_clients_email (email),
  UNIQUE KEY uq_clients_account_staff_id (account_staff_id),
  CONSTRAINT fk_clients_account_staff
    FOREIGN KEY (account_staff_id) REFERENCES staff(staff_id)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS orders (
  order_id INT NOT NULL AUTO_INCREMENT,
  client_id INT NULL,
  staff_id INT NULL,
  table_id INT NULL,
  order_date TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  total_amount DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  status VARCHAR(50) NOT NULL DEFAULT 'Новый',
  PRIMARY KEY (order_id),
  KEY idx_orders_date (order_date),
  KEY idx_orders_client_date (client_id, order_date),
  CONSTRAINT fk_orders_client FOREIGN KEY (client_id) REFERENCES clients(client_id)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT fk_orders_staff FOREIGN KEY (staff_id) REFERENCES staff(staff_id)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT fk_orders_table FOREIGN KEY (table_id) REFERENCES restaurant_tables(table_id)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS reviews (
  review_id INT NOT NULL AUTO_INCREMENT,
  client_id INT NULL,
  order_id INT NULL,
  rating INT NULL,
  comment TEXT NULL,
  review_date TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (review_id),
  CONSTRAINT chk_reviews_rating CHECK (rating IS NULL OR rating BETWEEN 1 AND 5),
  CONSTRAINT fk_reviews_client FOREIGN KEY (client_id) REFERENCES clients(client_id)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT fk_reviews_order FOREIGN KEY (order_id) REFERENCES orders(order_id)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS payments (
  payment_id INT NOT NULL AUTO_INCREMENT,
  order_id INT NULL,
  amount DECIMAL(10,2) NOT NULL,
  payment_method VARCHAR(50) NULL,
  payment_date TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (payment_id),
  KEY idx_payments_order (order_id),
  CONSTRAINT fk_payments_order FOREIGN KEY (order_id) REFERENCES orders(order_id)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS bookings (
  booking_id INT NOT NULL AUTO_INCREMENT,
  client_id INT NULL,
  table_id INT NULL,
  booking_date TIMESTAMP NOT NULL,
  guest_count INT NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'Активна',
  PRIMARY KEY (booking_id),
  KEY idx_bookings_table_date (table_id, booking_date),
  CONSTRAINT fk_bookings_client FOREIGN KEY (client_id) REFERENCES clients(client_id)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT fk_bookings_table FOREIGN KEY (table_id) REFERENCES restaurant_tables(table_id)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS menu_categories (
  category_id INT NOT NULL AUTO_INCREMENT,
  name VARCHAR(100) NOT NULL,
  PRIMARY KEY (category_id),
  UNIQUE KEY uq_menu_categories_name (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS menu_items (
  item_id INT NOT NULL AUTO_INCREMENT,
  category_id INT NULL,
  name VARCHAR(255) NOT NULL,
  price DECIMAL(10,2) NOT NULL,
  is_available TINYINT(1) NOT NULL DEFAULT 1,
  image_url VARCHAR(500) NULL,
  description TEXT NULL,
  PRIMARY KEY (item_id),
  KEY idx_menu_items_category (category_id),
  CONSTRAINT fk_menu_items_category FOREIGN KEY (category_id) REFERENCES menu_categories(category_id)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS order_items (
  order_item_id INT NOT NULL AUTO_INCREMENT,
  order_id INT NULL,
  item_id INT NULL,
  quantity INT NOT NULL,
  price_at_sale DECIMAL(10,2) NOT NULL,
  PRIMARY KEY (order_item_id),
  KEY idx_order_items_order_id (order_id),
  KEY idx_order_items_item_id (item_id),
  CONSTRAINT fk_order_items_order FOREIGN KEY (order_id) REFERENCES orders(order_id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_order_items_item FOREIGN KEY (item_id) REFERENCES menu_items(item_id)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS suppliers (
  supplier_id INT NOT NULL AUTO_INCREMENT,
  name VARCHAR(255) NOT NULL,
  PRIMARY KEY (supplier_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS products (
  product_id INT NOT NULL AUTO_INCREMENT,
  name VARCHAR(255) NOT NULL,
  current_stock_kg DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  min_stock_kg DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  supplier_id INT NULL,
  PRIMARY KEY (product_id),
  KEY idx_products_supplier (supplier_id),
  CONSTRAINT fk_products_supplier FOREIGN KEY (supplier_id) REFERENCES suppliers(supplier_id)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS dish_ingredients (
  recipe_id INT NOT NULL AUTO_INCREMENT,
  item_id INT NULL,
  product_id INT NULL,
  amount_kg DECIMAL(10,3) NOT NULL,
  PRIMARY KEY (recipe_id),
  KEY idx_dish_ingredients_item (item_id),
  KEY idx_dish_ingredients_product (product_id),
  CONSTRAINT fk_dish_ingredients_item FOREIGN KEY (item_id) REFERENCES menu_items(item_id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_dish_ingredients_product FOREIGN KEY (product_id) REFERENCES products(product_id)
    ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS deliveries (
  delivery_id INT NOT NULL AUTO_INCREMENT,
  delivery_date DATE NOT NULL,
  product_id INT NULL,
  quantity_kg DECIMAL(10,2) NOT NULL,
  status VARCHAR(50) NOT NULL,
  PRIMARY KEY (delivery_id),
  KEY idx_deliveries_product (product_id),
  CONSTRAINT fk_deliveries_product FOREIGN KEY (product_id) REFERENCES products(product_id)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Views are recreated so the script can also be rerun safely.
DROP VIEW IF EXISTS v_average_check;
CREATE VIEW v_average_check AS
SELECT ROUND(AVG(total_amount), 2) AS avg_check_amount,
       COUNT(*) AS total_orders
FROM orders
WHERE status NOT IN ('отменен', 'отменён', 'Отменена', 'Отменён', 'cancelled');

DROP VIEW IF EXISTS v_top_5_dishes;
CREATE VIEW v_top_5_dishes AS
SELECT mi.name AS dish_name,
       SUM(oi.quantity) AS total_quantity,
       SUM(oi.quantity * oi.price_at_sale) AS total_revenue
FROM order_items oi
JOIN menu_items mi ON mi.item_id = oi.item_id
JOIN orders o ON o.order_id = oi.order_id
WHERE o.status NOT IN ('отменен', 'отменён', 'Отменена', 'Отменён', 'cancelled')
GROUP BY mi.item_id, mi.name
ORDER BY total_quantity DESC
LIMIT 5;

DROP PROCEDURE IF EXISTS CalculateRestaurantBill;
DELIMITER $$
CREATE PROCEDURE CalculateRestaurantBill(IN p_order_id INT, OUT p_final DECIMAL(10,2))
BEGIN
  DECLARE v_subtotal DECIMAL(10,2) DEFAULT 0.00;
  DECLARE v_loyalty_points INT DEFAULT 0;
  DECLARE v_client_id INT DEFAULT NULL;

  SELECT client_id INTO v_client_id
  FROM orders WHERE order_id = p_order_id LIMIT 1;

  SELECT COALESCE(SUM(quantity * price_at_sale), 0)
  INTO v_subtotal
  FROM order_items WHERE order_id = p_order_id;

  IF v_client_id IS NOT NULL THEN
    SELECT COALESCE(loyalty_points, 0) INTO v_loyalty_points
    FROM clients WHERE client_id = v_client_id;
  END IF;

  IF v_subtotal > 2000 OR v_loyalty_points >= 100 THEN
    SET p_final = ROUND(v_subtotal * 0.95, 2);
  ELSE
    SET p_final = v_subtotal;
  END IF;

  UPDATE orders SET total_amount = p_final WHERE order_id = p_order_id;
END$$

DROP TRIGGER IF EXISTS deduct_stock_after_order_item$$
CREATE TRIGGER deduct_stock_after_order_item
AFTER INSERT ON order_items
FOR EACH ROW
BEGIN
  UPDATE products p
  JOIN dish_ingredients di ON di.product_id = p.product_id
  SET p.current_stock_kg = GREATEST(0, p.current_stock_kg - (di.amount_kg * NEW.quantity))
  WHERE di.item_id = NEW.item_id;
END$$

DROP TRIGGER IF EXISTS add_loyalty_points_after_order$$
CREATE TRIGGER add_loyalty_points_after_order
AFTER INSERT ON orders
FOR EACH ROW
BEGIN
  DECLARE points_to_add INT;
  SET points_to_add = FLOOR(NEW.total_amount / 100);
  IF NEW.client_id IS NOT NULL AND points_to_add > 0 THEN
    UPDATE clients
    SET loyalty_points = loyalty_points + points_to_add
    WHERE client_id = NEW.client_id;
  END IF;
END$$
DELIMITER ;

-- Minimal demo data. INSERT IGNORE prevents duplicates when rerunning the script.
INSERT IGNORE INTO staff (staff_id, full_name, role, login, password) VALUES
(1, 'Администратор', 'admin', 'admin', 'CHANGE_ME'),
(2, 'Менеджер', 'manager', 'manager', 'CHANGE_ME'),
(3, 'Официант', 'waiter', 'waiter1', 'CHANGE_ME');

INSERT IGNORE INTO restaurant_tables (table_number, capacity, status) VALUES
(1, 2, 'free'), (2, 2, 'free'), (3, 4, 'free'),
(4, 4, 'free'), (5, 6, 'free'), (6, 6, 'free');

INSERT IGNORE INTO menu_categories (category_id, name) VALUES
(1, 'Закуски'), (2, 'Основные блюда'), (3, 'Десерты'), (4, 'Напитки');

INSERT IGNORE INTO menu_items (item_id, category_id, name, price, is_available, image_url, description) VALUES
(1, 1, 'Салат Цезарь', 350.00, 1, 'https://images.unsplash.com/photo-1550304943-4f24f54ddde9?w=600', 'Салат с курицей, гренками и соусом Цезарь.'),
(2, 1, 'Брускетта с томатами', 250.00, 1, 'https://images.unsplash.com/photo-1572695157366-5e585ab2b69f?w=600', 'Хлеб чиабатта с томатами и базиликом.'),
(3, 2, 'Паста Карбонара', 400.00, 1, 'https://images.unsplash.com/photo-1612874742237-6526221588e3?w=600', 'Паста с сыром и сливочным соусом.'),
(4, 2, 'Стейк Рибай', 1200.00, 1, 'https://images.unsplash.com/photo-1600891964092-4316c288032e?w=600', 'Стейк из говядины на гриле.'),
(5, 3, 'Торт Наполеон', 300.00, 1, 'https://images.unsplash.com/photo-1559620192-032c4bc4674e?w=600', 'Слоёный торт с заварным кремом.'),
(6, 4, 'Мохито', 350.00, 1, 'https://images.unsplash.com/photo-1551538827-9c037cb4f32a?w=600', 'Освежающий напиток с лаймом и мятой.');

INSERT IGNORE INTO suppliers (supplier_id, name) VALUES
(1, 'Поставщик продуктов'), (2, 'Молочный поставщик'), (3, 'Овощная база');

INSERT IGNORE INTO products (product_id, name, current_stock_kg, min_stock_kg, supplier_id) VALUES
(1, 'Куриное филе', 50.00, 10.00, 1),
(2, 'Говядина', 30.00, 5.00, 1),
(3, 'Паста', 20.00, 5.00, 1),
(4, 'Помидоры', 15.00, 5.00, 3),
(5, 'Сливки', 10.00, 3.00, 2);

-- Link a customer account to its client profile in the same way as the supplied migration.
-- Existing user accounts get a profile if one does not already exist.
UPDATE clients c
JOIN staff s ON s.staff_id = c.account_staff_id
SET c.full_name = s.full_name
WHERE s.role = 'user' AND c.full_name <> s.full_name;

INSERT INTO clients (full_name, account_staff_id)
SELECT s.full_name, s.staff_id
FROM staff s
LEFT JOIN clients c ON c.account_staff_id = s.staff_id
WHERE s.role = 'user' AND c.client_id IS NULL;

SET FOREIGN_KEY_CHECKS = 1;

-- IMPORTANT:
-- Replace CHANGE_ME passwords with hashes generated by your backend.
-- Do not use the demo accounts in a public/production deployment.
