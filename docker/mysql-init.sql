-- ============================================================
--  Initialisation MySQL (exécuté au 1er démarrage du conteneur mysql)
--  - base applicative : meddetect
--  - base des métadonnées Airflow : airflow
-- ============================================================
CREATE DATABASE IF NOT EXISTS meddetect CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE DATABASE IF NOT EXISTS airflow   CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- L'utilisateur applicatif (MYSQL_USER) accède aux deux bases
GRANT ALL PRIVILEGES ON meddetect.* TO 'meddetect'@'%';
GRANT ALL PRIVILEGES ON airflow.*   TO 'meddetect'@'%';
FLUSH PRIVILEGES;
