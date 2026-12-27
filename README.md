# Surya Remanan · Forward Deployed AI Engineer

I work with the people doing the job, find where the workflow breaks, and build AI systems they can run after I hand them over.

[Portfolio](https://suryaremanan.vercel.app/) · [Source code](https://gitlab.com/ksuryaremanan) · [Technical writing](https://blog.paperspace.com/author/surya-remanan/) · [Email me](mailto:ksuryaremanan@gmail.com)

## What happens when the model contradicts itself?

At [Ship Fast](https://gitlab.com/ksuryaremanan/ship-fast), the AI website builder I co-founded, I built the moderation layer that checks user input before generation. One edge case captures the kind of engineering I like.

A model can label a request `safe` and still flag a policy violation in another field. If the application reads only the first field, the request goes through.

I used deterministic rules for clear cases and a classifier for decisions that needed context. The application checks the entire verdict before allowing generation. That can delay a legitimate request, a trade-off I chose over letting a contradictory result pass silently.

[Read the classifier](https://gitlab.com/ksuryaremanan/ship-fast/-/blob/main/convex/lib/moderation/content_moderation_classifier.ts) · [See the failure cases in the tests](https://gitlab.com/ksuryaremanan/ship-fast/-/blob/main/convex/lib/moderation/content_moderation_classifier.test.ts)

## Selected builds

| Project | Engineering decision |
| --- | --- |
| [**SAGE** · Voice negotiation](https://gitlab.com/ksuryaremanan/S.A.G.E) | Gemini Live talks to EV drivers. A [Python pricing service](https://gitlab.com/ksuryaremanan/S.A.G.E/-/blob/main/backend/app/services/negotiate.py) evaluates offers and can suggest a cheaper charging time. The voice model never has to invent a price. |
| [**BatteryForge AI** · Manufacturing](https://gitlab.com/ksuryaremanan/BatteryForgeAI) | A coordinator routes requests to specialists in defect detection, charging, fleet planning and maintenance. Emergency decisions stay with a human. Built with Gemini and Google ADK. |
| [**Vehicle damage detection** · Computer vision](https://gitlab.com/ksuryaremanan/Damaged-Car-parts-prediction-using-YOLOv8) | I collected and labeled images, trained YOLOv8 to detect eight types of damage, and built a FastAPI service and React interface. [Read my walkthrough on Paperspace](https://blog.paperspace.com/damaged-car-parts-detection-using-yolov8n-an-end-t/). |

## How I work with teams

- **Discovery** — I ask for three real examples, including one that went wrong. We agree on what a good outcome looks like and which decisions need a person.
- **Delivery** — I build one working path through the team's existing tools, then test what happens when data is missing, a service times out or a user changes their mind.
- **Handover** — I walk the team through the code, the evaluation cases and how to recover from a failed run.

I've built LLM workflows for security operations at Terraeagle, delivered computer vision and language model projects at Yinovise, and taught a sales team at E2E Networks how open-source models work.

**Based in India · Open to remote engineering roles and client projects.** [Tell me about a workflow that keeps breaking.](mailto:ksuryaremanan@gmail.com)
