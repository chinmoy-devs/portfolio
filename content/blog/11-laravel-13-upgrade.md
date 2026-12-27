---
title: Laravel 13: is it worth the upgrade?
topic: php
date: 2026-12-27
excerpt: The upgrade guide says ten minutes, and it may be right. What you get, the four changes to check first, and why projects on Laravel 12 should plan it for early 2027.
coverAlt: A white block with 12 and a taller red block with 13, joined by a small bridge, with a checklist between them
metaTitle: Laravel 13 upgrade: what is new and what to check
metaDescription: Laravel 13 adds an AI SDK, vector search and more attributes with few breaking changes. What to check before you upgrade from Laravel 12.
keywords: Laravel 13, Laravel 13 upgrade, Laravel AI SDK, Laravel 12 end of support, PHP attributes
---

Laravel 13 came out on 17 March 2026. The team kept the breaking changes few on purpose, and the official guide estimates ten minutes for the upgrade. So the question is less "is it hard" and more "is there a reason".

## The reason is the calendar

Laravel 12 stopped getting bug fixes on 13 August 2026. Security fixes end on **24 February 2027**, which is two months from now.

![A timeline from 2025 to 2028: Laravel 12 ends in February 2027, Laravel 13 is supported until March 2028](/blog/laravel-support-dates.webp "Bug fixes in the bright part, security fixes only in the pale part.")

Laravel 13 gets bug fixes until the third quarter of 2027 and security fixes until 17 March 2028. It needs PHP 8.3 or newer and also runs on [PHP 8.6](/blog/php-8-6-new-features).

## What you get

### AI without a pile of packages

There is now an official AI SDK with one way of talking to different companies. It covers text, pictures, sound and embeddings. This is a complete example from the docs:

```php
use Laravel\Ai\Audio;

$audio = Audio::of('I love coding with Laravel.')->generate();
```

### Search by meaning

A normal search for "cheap phone" does not find a product called "budget mobile". Vector search does, because it compares meaning. With PostgreSQL and its `pgvector` extension, it is now part of the query builder:

```php
$documents = DB::table('documents')
    ->whereVectorSimilarTo('embedding', 'Best wineries in Napa Valley')
    ->limit(10)
    ->get();
```

For a shop, a help center or a course website, this may be the best reason to upgrade.

### Rules next to the code

More settings can be written as PHP attributes. You see at the function who may call it, without opening the routes file:

```php
#[Middleware('auth')]
class CommentController
{
    #[Authorize('create', [Comment::class, 'post'])]
    public function store(Post $post)
    {
        // ...
    }
}
```

It is optional. The old way still works, and mixing both in one project helps nobody, so pick one.

### Small things

`Cache::touch()` makes a cache entry live longer without loading and saving it again. `Queue::route()` lets you say in one place which queue a job goes to.

## Check these four first

**1. The protection against forged requests has a new name.** It is called `PreventRequestForgery` and now also looks at where a request comes from. If your code mentions the old class, for example to exclude a payment callback, find those lines and test that callback.

**2. The cache no longer brings back objects.** A new setting, `serializable_classes`, is `false` by default. It protects you if your `APP_KEY` ever leaks. If you store your own objects in the cache, list those classes, or store arrays, which is the better habit anyway.

**3. `upsert` wants its second argument.** On MySQL, an empty `uniqueBy` used to pass. Now it throws an error.

**4. Names of cookies and cache keys may change.** If you never set them yourself, everyone could be logged out once after the upgrade. Set `SESSION_COOKIE`, `CACHE_PREFIX` and `REDIS_PREFIX` in your `.env` to the old values to avoid that.

One more, because it is dangerous in a quiet way. In older versions, a `delete` with a join on MySQL could ignore its `limit` and delete more than you wrote. Laravel 13 includes the limit in the query. MySQL does not support that combination, so you now get an error. The error is the better outcome.

## Ten minutes, really?

For a small project with a few packages, yes. Raise these in `composer.json` and run `composer update`:

```bash
composer require laravel/framework:^13.0 laravel/tinker:^3.0 -W
composer require --dev phpunit/phpunit:^12.0 -W
```

What takes longer is the packages of other people. Look at yours one by one: admin panel, permissions, payment, PDF. If one is not ready, wait for it, but not beyond February.

And before any of this: a backup of the database, and a copy of the site to try it on.

## Sources

- [Laravel 13 release notes](https://laravel.com/docs/13.x/releases), also for the support dates
- [Upgrade guide from 12 to 13](https://laravel.com/docs/13.x/upgrade)

While you are in the code, look for [the N+1 problem](/blog/laravel-n-plus-1). It is the most common reason for a slow Laravel page.
