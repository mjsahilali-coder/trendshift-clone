# Root Dockerfile for platforms that only detect a Dockerfile at the repository root
# (SnapDeploy). The build context is the repository root, and the Laravel app lives
# in backend/. backend/Dockerfile serves the same purpose when backend/ is used as
# the build context directly.
FROM php:8.3-apache

RUN apt-get update && apt-get install -y \
    git unzip libzip-dev libicu-dev libonig-dev libxml2-dev \
    libpng-dev libjpeg-dev libfreetype6-dev \
    && docker-php-ext-configure gd --with-freetype --with-jpeg \
    && docker-php-ext-install pdo_mysql mbstring bcmath exif pcntl gd zip intl opcache \
    && a2enmod rewrite headers \
    && sed -i 's/Listen 80/Listen 3000/' /etc/apache2/ports.conf \
    && sed -i 's/:80>/:3000>/' /etc/apache2/sites-available/000-default.conf \
    && rm -rf /var/lib/apt/lists/*

COPY --from=composer:2 /usr/bin/composer /usr/bin/composer

ENV APACHE_DOCUMENT_ROOT=/var/www/html/public
ENV MYSQL_ATTR_SSL_CA=/etc/ssl/certs/tidb-ca.pem

RUN sed -ri 's!/var/www/html!${APACHE_DOCUMENT_ROOT}!g' /etc/apache2/sites-available/*.conf \
    && sed -ri 's!/var/www/!${APACHE_DOCUMENT_ROOT}!g' /etc/apache2/apache2.conf \
    && printf '\n<Directory ${APACHE_DOCUMENT_ROOT}>\n    Options FollowSymLinks\n    AllowOverride All\n    Require all granted\n</Directory>\n' >> /etc/apache2/apache2.conf

WORKDIR /var/www/html

COPY backend/ .

COPY backend/certs/ca.pem /etc/ssl/certs/tidb-ca.pem

RUN composer install --no-dev --optimize-autoloader --no-interaction \
    && chown -R www-data:www-data storage bootstrap/cache

EXPOSE 3000

# Listen on $PORT when the platform injects one (Render), otherwise default to 3000.
CMD ["sh", "-c", "APP_PORT=${PORT:-3000}; sed -ri \"s/^Listen 3000$/Listen ${APP_PORT}/\" /etc/apache2/ports.conf; sed -ri \"s/:3000>/:${APP_PORT}>/\" /etc/apache2/sites-available/000-default.conf; mkdir -p storage/logs storage/framework/cache/data storage/framework/sessions storage/framework/views bootstrap/cache; php artisan migrate --force --graceful --no-interaction --path=database/migrations/2026_12_31_000001_create_security_scans_table.php --path=database/migrations/2026_12_31_000002_create_security_scan_findings_table.php >> storage/logs/migrate.log 2>&1; chown -R www-data:www-data storage bootstrap/cache 2>/dev/null || true; (while true; do php artisan queue:work database --queue=security --sleep=2 --tries=1 --timeout=180 >> storage/logs/queue.log 2>&1; sleep 2; done) & exec apache2-foreground"]
