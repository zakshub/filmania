# Temporal Taste Model

## Status

Research and optional future capability. Not a blocker for the first usable discovery release.

## Context from the owner's Recommend concept

The owner previously explored a daily recommendation schedule spanning a full 24-hour cycle, with different viewing suggestions at different times. The concept included changing the mix across the day rather than permanently assigning one genre to each hour.

The owner's described broad pattern included lighter or familiar comedy at some early hours, conceptual and workplace or ensemble comedy in daytime, higher-energy adventure or action later, and more psychological, mysterious, science-fiction or horror experiences later in the day, returning toward lighter material near the next morning.

This is personal historical context, not a universal behavioural rule and not a verified complete personal film list.

## Product opportunity

Separate:
1. enduring taste: relatively stable preference profile
2. current intent: what the user wants now
3. context: available time, time of day or viewing situation
4. feedback: whether the recommendation actually worked

Do not silently rewrite enduring taste from one contextual choice.

## Candidate contextual inputs

- available viewing duration
- desired intensity
- desired emotional experience
- time of day, only if the user opts in
- whether the user wants a film or series episode
- recent viewing history

## Candidate experience

A user may save named contexts such as "short watch", "light viewing", "high intensity" or "thought-provoking". These are user-defined labels, not fixed universal presets.

## Privacy and control

- Contextual inference must be transparent.
- Time-based personalization should be optional.
- Users can inspect, edit and delete contextual profiles.
- Do not infer sensitive traits.
- Do not assume the user is watching at the time a recommendation is delivered.

## Validation questions

- Does context improve recommendation satisfaction?
- Are saved contexts easier than time-of-day rules?
- How much history is needed?
- Can the user understand why a result changed?
- Does context reduce or increase discovery diversity?

## Release recommendation

Prototype only after core recommendation quality and personal taste feedback are working. Do not put automated hourly notifications into the first release without explicit product validation.
