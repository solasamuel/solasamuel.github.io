---
title: Fixture post, older
standfirst: Used only by the build tests.
date: 2026-11-01
updated: 2026-11-03
pillar: security
format: research
summary: A fixture used by the build tests.
shows: That the components render.
does_not_show: Anything about the real site.
limitations: A test fixture.
corrections:
  - date: 2026-11-02
    note: First correction.
  - date: 2026-11-03
    note: Second correction.
---

## Payload

The block below must render as text.

{% inert %}
%% [EXAMPLE PAYLOAD TEXT, SYNTHETIC] %%
![](http://canary.test/[CANARY-ID])

[click me](https://example.test/x) <img src=x>
{% endinert %}

After the block.
