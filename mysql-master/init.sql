CREATE DATABASE IF NOT EXISTS selecciones_db
CHARACTER SET utf8mb4
COLLATE utf8mb4_unicode_ci;

USE selecciones_db;

CREATE TABLE IF NOT EXISTS selecciones (
    id INT PRIMARY KEY,
    nombre VARCHAR(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
    entrenador VARCHAR(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci,
    ranking_fifa INT,
    participaciones INT,
    campeonatos INT
) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE USER IF NOT EXISTS 'replica_user'@'%' IDENTIFIED BY 'replica_pass';
GRANT REPLICATION SLAVE ON *.* TO 'replica_user'@'%';

CREATE USER IF NOT EXISTS 'appuser'@'%' IDENTIFIED BY 'apppass';
GRANT ALL PRIVILEGES ON selecciones_db.* TO 'appuser'@'%';

FLUSH PRIVILEGES;