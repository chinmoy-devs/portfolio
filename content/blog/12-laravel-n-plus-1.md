---
title: The N+1 problem: why a Laravel page asks the database 101 times
topic: bugs
date: 2026-12-27
excerpt: Nothing is broken, no error appears, and the page still gets slower with every new order. How to recognize this bug, fix it in one line, and let Laravel find it for you.
coverAlt: A page and a database joined by one thick blue line and by a hundred thin white ones
metaTitle: Laravel N+1 query problem: find it and fix it
metaDescription: The Laravel N+1 problem makes pages slower as data grows. How to spot it, fix it using with(), and make Laravel warn you before it goes online.
keywords: Laravel N+1, eager loading, preventLazyLoading, slow Laravel page, Eloquent performance
---

You test a page with five orders and it is quick. A year later the shop has thousands of orders, the page takes four seconds, and nobody changed the code. In a Laravel project, the N+1 problem is the first thing to look for.

## Three harmless lines

```php
$orders = Order::latest()->limit(100)->get();

foreach ($orders as $order) {
    echo $order->customer->name;
}
```

It reads well, and it works. This is what the database gets:

```sql
select * from orders order by created_at desc limit 100
select * from customers where id = 12 limit 1
select * from customers where id = 47 limit 1
select * from customers where id = 12 limit 1
-- … and so on, 100 times
```

One query for the list, plus one for every row in it. That is the N+1: with 100 orders, 101 queries. Even the same customer is fetched again for each of their orders.

The cause is that `$order->customer` looks like a value but is a question to the database. Laravel asks it at the moment you touch it. That is called lazy loading.

![Left: a page connected with a database by 101 lines. Right: the same page connected by 2 lines](/blog/101-queries-or-2.webp "The same page with the same result. Only the number of trips is different.")

## Why five orders hide it

Every query has to travel to the database and back. Say that takes 2 milliseconds. Six queries are 12 milliseconds, which nobody feels. 101 are about 200. Add the products of each order, and the category of each product, and you are at several hundred queries for one page.

If the database is on another server, every trip takes longer, and the same code gets slower again.

## The fix is one word

Say at the beginning what you will need:

```php
$orders = Order::with('customer')->latest()->limit(100)->get();
```

Now there are two queries, no matter how many orders:

```sql
select * from orders order by created_at desc limit 100
select * from customers where id in (12, 47, 63, …)
```

Dots go deeper, and you can limit the columns:

```php
Order::with(['customer:id,name', 'items.product'])->get();
```

If you only need a number, do not load the rows at all:

```php
Order::withCount('items')->get(); // gives $order->items_count
```

## Let Laravel find it

People forget. So let the framework complain while you develop. Put this in `AppServiceProvider`:

```php
use Illuminate\Database\Eloquent\Model;

public function boot(): void
{
    Model::preventLazyLoading(! $this->app->isProduction());
}
```

From now on, a forgotten `with()` throws an error on your computer, with the name of the relationship. On the live site nothing changes for visitors.

In an old project this will hit you in many places on the first day. You can write to the log first and work through the list:

```php
Model::handleLazyLoadingViolationUsing(function (Model $model, string $relation) {
    info('Lazy loaded ['.$relation.'] on ['.$model::class.']');
});
```

## Or let Laravel fix it

There is also a switch that solves most cases by itself:

```php
Model::automaticallyEagerLoadRelationships();
```

When you touch `$order->customer` on the first order, Laravel loads the customers for the whole list in one go. That is convenient, and in an old project it can help within a minute.

For new code the strict version is the better choice. It makes you think about what a page needs. The automatic one also hides it when a page loads far too much.

## Where it likes to hide

- **In Blade files.** `{{ $post->author->name }}` inside a `@foreach` is the classic.
- **In API resources.** Use `$this->whenLoaded('author')`, so a field appears only if it was loaded.
- **In computed attributes** of a model that touch a relationship.
- **In exports and queued jobs**, where nobody waits for the page and so nobody notices.

To see what a page does, install Laravel Debugbar on your computer and look at the number of queries. Below twenty is usually fine. If it grows when you add rows, you have found it.

This is not special to Laravel. Prisma, Django and Rails have the same problem, and so does a React page that calls an API once for every row of a list.

## Sources

- [Eager loading](https://laravel.com/docs/13.x/eloquent-relationships#eager-loading) in the Laravel docs, with `preventLazyLoading` and automatic eager loading
- [Conditional relationships in API resources](https://laravel.com/docs/13.x/eloquent-resources#conditional-relationships)

Planning an update as well? [What to check before Laravel 13](/blog/laravel-13-upgrade).
