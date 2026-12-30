# Fitreak · FEEDBACK

Independent opt-in sound and vibration. Visual and accessible status always accompanies writes.

src/shared/feedback.ts synthesizes a short sine pulse with a gain envelope. The table lists starting Hz and vibration milliseconds.

| Action | Hz | ms |
| --- | ---: | ---: |
| Save |460|10|
| Done |660|22|
| Skip |300|12|
| Undo |380|12|
| Water |720|14|
| Meal |540|18|
| Taken |610|16|
| Goal |850|35|
| Finish |920|48|
| Milestone |980|55|
| Error |190|40|

Unlock Web Audio during user action. Trigger success only on a confirmed response. Replace the previous oscillator and suppress repeats under 160ms. Hidden pages stop playback. Unsupported or blocked audio and vibration silently fall back to text and state changes. Device feedback requires hands-on testing.
