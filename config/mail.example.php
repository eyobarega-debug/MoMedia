<?php
/**
 * Yegara cPanel SMTP Configuration Template
 *
 * Copy this file to `config/mail.php` on your cPanel server and fill in
 * your mailbox SMTP credentials. Never commit `config/mail.php` to Git.
 */

return [
    'smtp_host'   => 'mail.yourdomain.com',
    'smtp_port'   => 465,
    'smtp_secure' => 'ssl', // 'ssl' for port 465, 'tls' for port 587
    'smtp_user'   => 'noreply@yourdomain.com',
    'smtp_pass'   => 'REPLACE_WITH_CPANEL_EMAIL_PASSWORD',
    'from_email'  => 'noreply@yourdomain.com',
    'from_name'   => 'MoMedia PLC Website',
];
