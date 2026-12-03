# HappyNest PHP Form Setup

The website forms are now connected to:

`api/enquiry.php`

All successful submissions are emailed to:

`sureshbabu.sokkamohan@gmail.com`

## Forms covered

- Contact / course enquiry
- Book a Demo / Quick Enquiry
- Ask for Timings
- Request Fee Details
- Check Availability

The clicked request type is included in the email subject and message.

## Server requirement

Your hosting account must support PHP 7.4+ and PHP's `mail()` function.

Upload the complete website to a PHP-enabled web server. Opening the HTML files
directly from a computer (`file://`) will not send email.

## Important mail-delivery note

Many shared hosts configure `mail()` automatically. Some hosts disable it or
mail sent through it may be filtered by Gmail.

For best production reliability, configure authenticated SMTP through your
hosting provider or a transactional email service. Do not put a Gmail password
or App Password into public HTML/JavaScript files.

The supplied PHP handler intentionally keeps the destination email on the
server side and uses a domain-based `From:` address to improve SPF/DMARC
compatibility.

## Test checklist

1. Upload all files, including the `/api/` folder.
2. Open the website through `https://your-domain/...`.
3. Submit the Contact form.
4. Test all three home-page buttons:
   - Ask for Timings
   - Request Fee Details
   - Check Availability
5. Check Inbox and Spam for `sureshbabu.sokkamohan@gmail.com`.
6. If the page reports a server mail error, enable PHP mail on the host or move
   the handler to authenticated SMTP.

## Security included

- Server-side field validation
- Email-header injection protection
- HTML stripping / length limits
- Hidden honeypot spam field
- Minimum form-fill-time check
- Fixed server-side recipient address
- JSON error responses without exposing PHP/server internals
