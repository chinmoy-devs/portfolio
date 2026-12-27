---
title: PHP 8.6 in practice: what is new and what can break
topic: php
date: 2026-12-27
excerpt: Functions with a question mark, a real clamp(), safer sessions, and a few changes that may surprise an older project. Also: PHP 8.2 gets no more security fixes after this month.
coverAlt: A large 8.6 made of purple blocks, and in front of it a yellow question mark that drops between two brackets
metaTitle: PHP 8.6: new features, breaking changes, upgrade tips
metaDescription: PHP 8.6 brings partial function application, clamp() and safer sessions. What can break, which versions still get fixes, and how to upgrade.
keywords: PHP 8.6, PHP 8.6 new features, partial function application, PHP upgrade, PHP 8.2 end of life
---

PHP 8.6 was released on 19 November 2026. It is not a revolution, but it has two or three things you will use every week, and some new defaults you should know before you update a live site.

## First, the dates

This matters more than any new feature:

| Version | Bug fixes until | Security fixes until |
| --- | --- | --- |
| 8.2 | ended | **31 December 2026** |
| 8.3 | ended | 31 December 2027 |
| 8.4 | 31 December 2026 | 31 December 2028 |
| 8.5 | 31 December 2027 | 31 December 2029 |
| 8.6 | 31 December 2028 | 31 December 2030 |

If a site of yours still runs on 8.2, it will not get security fixes in the new year. You can see the version in your hosting panel, or with `php -v`.

## The question mark

The feature people will talk about is partial function application. Put a `?` where a value is still missing, and you get a function that waits for it:

```php
$slugs = array_map(str_replace(' ', '-', ?), $titles);
```

Before, you had to write a small function around it:

```php
$slugs = array_map(fn ($title) => str_replace(' ', '-', $title), $titles);
```

![The call str_replace with a gap marked by a question mark, and three titles that are dropped into the gap one after the other](/blog/php-question-mark.webp "The question mark keeps a place free. Every title is put into it in turn.")

It goes well with the pipe operator from PHP 8.5, which passes a value from one function to the next:

```php
$slug = $title
    |> trim(...)
    |> strtolower(...)
    |> str_replace(' ', '-', ?);
```

You read it from top to bottom, in the order it happens.

## clamp(), finally

Keeping a number between two limits used to look like a puzzle:

```php
$page = max(1, min($page, $lastPage));
```

Now it says what it does:

```php
$page = clamp($page, 1, $lastPage);
```

If your project has its own global function called `clamp`, there will be a conflict. Look for it before you update.

## Safer sessions, and one trap

Three settings have a better default now:

- `session.use_strict_mode` is on
- `session.cookie_httponly` is on, so JavaScript cannot read the session cookie
- `session.cookie_samesite` is `Lax`

The last one deserves a second look if you take payments. With `Lax`, the browser leaves the cookie out when another website sends a form to yours. Some payment pages bring the customer back in just that way, with a POST request. Your script would then find an empty session, and the customer looks logged out right after paying.

Test that way back. The clean solution is to find the order by its number in the message from the payment company, and never by the session. Laravel sets its session cookies itself, so this mostly concerns plain PHP projects.

## Other things that can break

- **`return` inside `finally`** now gives a warning. It silently swallowed errors, so the warning is doing you a favor.
- **`trim()` also removes the form feed character.** Hardly anyone will notice.
- **`fclose()`, `file_put_contents()` and `copy()`** return `false` when the last bit could not be written, for example because the disk is full. Before, they ignored it.
- **`is_integer()`, `is_double()` and `doubleval()`** are on their way out. Use `is_int()`, `is_float()` and `floatval()`.
- **`mb_ereg()` and `mb_split()`** too. `preg_match()` and `preg_split()` with the `u` modifier replace them.
- **`let` and `is`** should no longer be the names of functions or classes. PHP is keeping them for later.

## How to update without a bad evening

1. Make a copy of the site, with a copy of the database.
2. Run `composer update` there and look for packages that do not allow 8.6 yet.
3. Switch the copy to 8.6 with warnings turned on, and click through everything that earns money: login, cart, payment, email.
4. Read the log. Much of what is a warning today can become an error in PHP 9.
5. Then update the real site.

If one package holds you back, 8.5 is a good place to wait. It gets bug fixes for another year.

Using Laravel? [Version 13](/blog/laravel-13-upgrade) runs on everything from PHP 8.3 to 8.6.

## Sources

- [PHP 8.6 release page](https://www.php.net/releases/8.6/en.php)
- [Supported versions](https://www.php.net/supported-versions.php)
- [Moving from 8.5 to 8.6: incompatible changes](https://www.php.net/manual/en/migration86.incompatible.php) and [deprecated features](https://www.php.net/manual/en/migration86.deprecated.php)
