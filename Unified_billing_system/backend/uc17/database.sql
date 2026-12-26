CREATE DATABASE ubs_db;
USE ubs_db;
CREATE TABLE customers(
customer_id VARCHAR(20) PRIMARY KEY,
customer_name VARCHAR(100) NOT NULL,
phone VARCHAR(15),
email VARCHAR(100)
);
CREATE TABLE invoices(
id INT AUTO_INCREMENT PRIMARY KEY,
invoice_number VARCHAR(20) UNIQUE,
customer_id VARCHAR(20),
invoice_date DATE NOT NULL,
subtotal DECIMAL(10,2) DEFAULT 0,
discount DECIMAL(10,2) DEFAULT 0,
gst_percent DECIMAL(5,2) DEFAULT 18,
gst_amount DECIMAL(10,2) DEFAULT 0,
grand_total DECIMAL(10,2) DEFAULT 0,
FOREIGN KEY(customer_id)
REFERENCES customers (customer_id)
);
CREATE TABLE invoice_item(
id INT PRIMARY KEY AUTO_INCREMENT,
invoice_id INT NOT NULL,
product_name VARCHAR(100) NOT NULL,
price DECIMAL (10,2) NOT NULL,
quantity INT NOT NULL,
amount DECIMAL(10,2) NOT NULL,
FOREIGN KEY (invoice_id)
REFERENCES invoices (id)
ON DELETE CASCADE
);
-- Sample data only. Do not put real personal details in this file.
INSERT INTO customers(customer_id,customer_name,phone,email)
VALUES('CUST001','Sample Customer One','0000000001','customer1@example.com'),
('CUST002','Sample Customer Two','0000000002','customer2@example.com'),
('CUST003','Sample Customer Three','0000000003','customer3@example.com');
