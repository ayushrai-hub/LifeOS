# Search

Deterministic keyword search across life.ayushrai.site.

- HTML UI: https://life.ayushrai.site/sites/search
- Index JSON: https://life.ayushrai.site/sites/search/index.json

The index is generated at build time from public pages, project case studies, skills, and developer docs. No LLM is used. Missing keywords return no results plus related suggestions.

Examples:

- [Where is the story page?](https://life.ayushrai.site/sites/search?q=Where%20is%20the%20story%20page) → `/about/story`
- [LangGraph](https://life.ayushrai.site/sites/search?q=LangGraph) → Adaptive RAG
- [GTM](https://life.ayushrai.site/sites/search?q=GTM) → GTM-Strato / Massify / work
- [What is MCP?](https://life.ayushrai.site/sites/search?q=What%20is%20MCP) → Developers / MCP
