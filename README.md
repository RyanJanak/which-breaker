<h1>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/RyanJanak/which-breaker/main/custom_components/which_breaker/brand/dark_logo.png">
    <img src="https://raw.githubusercontent.com/RyanJanak/which-breaker/main/custom_components/which_breaker/brand/logo.png" alt="Which Breaker" height="128">
  </picture>
</h1>

Find the breaker for any outlet, and see everything each breaker feeds. For Home Assistant.

It adds a Breakers page to the sidebar, with a drawing of the breaker box beside a floor plan, and an
optional dashboard card. Anyone signed in can look. Only admins can edit. It never controls anything.

**This shows what someone recorded, not whether a wire is dead. Always test before touching.**

## Before you install

This is an early version. It starts empty and needs a panel file to import. There is no way yet to draw
a floor plan or set up a new panel inside the app, so it is not much use without a file. Those are planned for 1.0.0.

## Install

1. In Home Assistant, go to Settings > Marketplace and select Add from link.
2. Enter `https://github.com/RyanJanak/which-breaker` and select Add.
3. Open Which Breaker in the list and select Install. Restart Home Assistant if it asks.
4. If setup does not open by itself, go to Settings > Devices & services > Add integration > Which Breaker.
5. Open Breakers in the sidebar and choose your panel file.

Tested on Home Assistant 2026.12.3.

## Your data

Your panel and floor plan stay in your Home Assistant's own storage and are only sent to people who are
signed in. Nothing goes to any other service. Never put your panel file in `/config/www`: files there can
be opened without signing in.

## Remove it

Delete Which Breaker under Settings > Devices & services, remove it in the Marketplace, and restart. Use Export on
the page first if you want a copy of your panel.
