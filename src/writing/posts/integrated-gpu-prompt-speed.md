---
title: A 2016 integrated GPU reads prompts six times faster than its CPU
standfirst: >-
  On a nine-year-old laptop, moving llama.cpp's prompt processing from the CPU
  to the built-in Radeon graphics through Vulkan took it from about 6.5 to
  about 40 tokens a second. Generation barely moved. Here is why, and how to
  check it on your own machine.
# The publication date is not yet known; see PLACEHOLDERS.md.
date: 2027-01-09
updated: 2027-01-09
summary: >-
  Prompt reading is limited by arithmetic, which an old graphics chip has more
  of. Generation barely moves.
pillar: private-ai
format: benchmark
shows: Prompt reading is limited by arithmetic, which the graphics chip has more of.
does_not_show: Anything about other hardware, other models, or stability over long runs.
limitations: >-
  One machine, one model, one quantisation. The figures are approximate and
  come from short benchmark runs. Nothing here tests whether the graphics
  driver stays stable over hours of use.
doi: 10.5281/zenodo.[TO BE ISSUED]
draft: true
chart: speeds
tables:
  speeds:
    caption: AMD FX-9800P with Radeon R7 graphics
    columns:
      - { label: Configuration }
      - { label: Prompt tok/s, numeric: true }
      - { label: Generation tok/s, numeric: true }
    rows:
      - ["CPU, 3 threads", "~6.5", "~2.5"]
      - ["Vulkan, all layers", "~40", "~3.0"]
    highlight: [[1, 1]]
    chart:
      groups: [Prompt processing, Generation]
      series: [CPU, Vulkan]
      unit: tokens per second
      axis: tokens per second (longer is faster)
      caption: Same figures as Table 1. Reading speeds up about sixfold; writing hardly changes.
---

## Two limits, not one

A language model does two different jobs in every reply. First it reads the prompt, working through every token it has been given. Then it writes, one token at a time. On a small machine these two jobs run into different walls.

Reading is arithmetic: many tokens are processed together, so the speed depends on how much calculation the processor can do. Writing is dominated by fetching the model's weights from memory for each new token, so the speed depends on how fast memory can deliver them. The laptop's graphics chip can calculate far more than its processor, but it shares the same memory.

## The measurement

Model: Qwen3.5-4B at Q4_K_M. Memory: one 8 GB DDR4-1866 module, single channel. Both builds are llama.cpp from the same source.

{% datatable "speeds" %}

{% chart %}

## Check it on your machine

Build llama.cpp twice, once plain and once with Vulkan, then run the benchmark with each.

```shell
llama-bench -m model.gguf -t 2,4
llama-bench -m model.gguf -ngl 99
```

## References

1. llama.cpp, [github.com/ggml-org/llama.cpp](https://github.com/ggml-org/llama.cpp).
2. Hardware note for the test machine, \[link to be supplied\].
