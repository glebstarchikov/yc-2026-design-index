import json, os
BASE=os.environ.get('BASE_URL','https://yc-2026-design-index.vercel.app').rstrip('/')
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BT=chr(96)
d=json.load(open(f'{ROOT}/data/designs.json'))
summary=open(f'{ROOT}/data/summary.md').read()
head=f"""# YC 2026 Design Index

> Screenshots, design tokens and research on 409 Y Combinator Winter 2026 (W26, 190 sites) and Summer 2026 (S26, 219 sites) landing pages, captured 13 Dec 2026 at 1440x900. Built for designers and coding agents looking for real references.

## Endpoints
- Site: {BASE}/
- Remote MCP server (Streamable HTTP, JSON-RPC 2.0, no auth): {BASE}/api/mcp
  - Tools: search_designs (filter by batch, theme, stack, font, cta, hero_visual, has_yc_badge, query, limit), get_design (slug), get_design_stats, get_design_rules
- REST: {BASE}/api/companies?batch=W26&theme=dark&font=serif&limit=20 (params: batch, theme, stack, font, cta, hero_visual, has_yc_badge, q, limit, offset)
- REST: {BASE}/api/stats (quantitative breakdown)
- Screenshots: {BASE}/screenshots/{{batch}}/{{slug}}.webp (1200px WebP)
- Full text: {BASE}/llms-full.txt (research write-up + every site on one line)
- Dataset and code: https://github.com/glebstarchikov/yc-2026-design-index (data/designs.json, data/stats.json, data/summary.md)

## MCP setup
- Claude Code: claude mcp add --transport http yc-designs {BASE}/api/mcp
- Cursor (.cursor/mcp.json): {{"mcpServers": {{"yc-designs": {{"url": "{BASE}/api/mcp"}}}}}}
- Codex (~/.codex/config.toml): [mcp_servers.yc-designs] url = "{BASE}/api/mcp"

## Key findings
- 60.9% light theme, 39.1% dark. Next.js 46.7%, Tailwind 41.3%, no-code builders 7.3%.
- Inter 23.7%, system stack 15.9%, Geist 15.2%; 14.4% use a serif headline.
- Median headline 6 words, 64px, light weight, tight tracking; 64.8% left-aligned.
- Primary CTA is demo/sales on 36.7% ("Book a demo" most common); self-serve 14.9%.
- 71.9% mention Y Combinator, 51.8% above the fold. Only 14.9% show real product UI in the hero.
"""
open(f'{ROOT}/public/llms.txt','w').write(head)
lines=[]
for x in d:
    f=x['fonts']
    lines.append(f"- {x['name']} [{x['batch']}] slug={x['slug']} | {x['website']} | {x['theme']} | head: {f['headline']} ({x['font_type']}) body: {f['body']} | stack: {', '.join([x['stack']['builder']]+x['stack']['signals'])} | hero visual: {x['hero']['visual']} | CTA: {x['cta']['text'] or '-'} ({x['cta']['type']}) | palette: {' '.join(x['palette'])} | yc_badge: {str(x['yc_badge']).lower()} | headline: \"{x['hero']['headline'][:140]}\" | screenshot: {BASE}{x['screenshot']}")
s=summary.replace(BT+'stats.json'+BT+' / '+BT+'analysis_rows.json'+BT, BT+'data/stats.json'+BT)
full=head+"\n\n---\n\n"+s.strip()+"\n\n---\n\n## All 409 sites\n\n"+"\n".join(lines)+"\n"
open(f'{ROOT}/public/llms-full.txt','w').write(full)
print(len(head),len(full))
