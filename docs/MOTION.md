# Fitreak · MOTION

Feedback should confirm saves. Use interruptible transitions, spring return for drags, and instant reduced motion. Keep media still when hidden.

| Trigger | Treatment | Interruption and fallback |
| --- | --- | --- |
| Brand and forward route | 280ms opacity and short translation | Unmount cancels. Browser history avoids replay |
| Onboarding step | Directional 280ms slide and 420ms progress | New question replaces prior step |
| Press | 140ms scale to .97 | Release or cancellation reverses |
| Sheet | 280ms rise, backdrop 240ms fade | Escape, backdrop, close or downward drag past 90px returns focus |
| Exercise | Direct horizontal drag, 85px or velocity threshold, spring 450/36, 240ms next card | Short release snaps back. Save gates advancement. Reduced mode tightens return |
| Diagram | 2.4s SVG pose loop | Pause control, visibility and intersection restore still |
| Metric | 240ms requestAnimationFrame interpolation | Restart from displayed value and cancel prior frame |
| Progress | 420ms transform or SVG dash offset | Transition from current position |
| Water | 800ms translation, 8s linear wave | Replace level target without restarting wave |
| Chart and status | 240ms and 140ms fades | New content replaces old |
| Summary and water goal | 800ms restrained scale and opacity | No interaction delay |

UI easing uses cubic-bezier(.23,1,.32,1). Reduced motion disables CSS animations and transitions, updates numbers immediately and removes demo movement. OS preference wins. Pause hidden document animation. Physical drag feel and frame pacing still need device verification.
