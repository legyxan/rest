-- Выполнить один раз в базе restaurant_db до запуска обновлённого backend.
USE restaurant_db;

-- Миграция связывает клиентские аккаунты из staff с карточками clients.

ALTER TABLE clients
  ADD COLUMN account_staff_id INT NULL AFTER client_id;

CREATE UNIQUE INDEX uq_clients_account_staff_id ON clients(account_staff_id);

ALTER TABLE clients
  ADD CONSTRAINT fk_clients_account_staff
  FOREIGN KEY (account_staff_id) REFERENCES staff(staff_id)
  ON DELETE SET NULL ON UPDATE CASCADE;

-- Привязываем существующие клиентские учётные записи по совпадающему ФИО.
UPDATE clients c
JOIN staff s ON s.full_name = c.full_name AND s.role = 'user'
SET c.account_staff_id = s.staff_id
WHERE c.account_staff_id IS NULL;

-- Создаём профиль для клиентских аккаунтов, у которых ещё нет строки в clients.
INSERT INTO clients (full_name, account_staff_id)
SELECT s.full_name, s.staff_id
FROM staff s
LEFT JOIN clients c ON c.account_staff_id = s.staff_id
WHERE s.role = 'user' AND c.client_id IS NULL;

-- Индекс ускоряет выборку личных заказов и бронирований по аккаунту.
CREATE INDEX idx_bookings_table_date ON bookings(table_id, booking_date);
CREATE INDEX idx_orders_client_date ON orders(client_id, order_date);
