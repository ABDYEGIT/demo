# Kurulu Yetenekler (Skills & Plugins)

Bu depo, Claude Code yeteneklerini **proje düzeyinde** taşır. Depoyu klonlayıp
Claude Code ile açtığın her bilgisayarda aşağıdakiler otomatik yüklenir —
tekrar kurulum gerekmez.

## Otomatik yüklenenler

### Plugin'ler (`.claude/settings.json`)

İlk oturum açılışında Claude Code bu marketplace'leri ekleyip plugin'leri
kurmayı önerir (onaylaman yeterli):

| Plugin | Kaynak | Ne yapar |
|---|---|---|
| ui-ux-pro-max | [nextlevelbuilder/ui-ux-pro-max-skill](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) | UI/UX tasarım zekâsı (84 stil, 192 palet) |
| superpowers | [obra/superpowers](https://github.com/obra/superpowers) | Yazılım geliştirme metodolojisi (TDD, debug, planlama) |
| andrej-karpathy-skills | [multica-ai/andrej-karpathy-skills](https://github.com/multica-ai/andrej-karpathy-skills) | Karpathy prensipleri: önce düşün, basitlik, cerrahi değişiklik |
| frontend-design | [anthropics/claude-code](https://github.com/anthropics/claude-code/blob/main/plugins/frontend-design/skills/frontend-design/SKILL.md) | Anthropic resmi frontend tasarım skill'i |
| example-skills | [anthropics/skills](https://github.com/anthropics/skills) | canvas-design dahil Anthropic örnek skill'leri |
| blender | [jithinolickal/blender](https://github.com/jithinolickal/blender) | Blender 3D tasarım workflow'u (MCP tabanlı) |

### Proje skill'leri (`.claude/skills/`)

- **blender-expert** — Blender 4.x uzman bilgisi ([mhd347/blender-expert-skill](https://github.com/mhd347/blender-expert-skill))
- **16 Blender otomasyon skill'i** ([kevinbadi/blender-skills](https://github.com/kevinbadi/blender-skills)):
  blender-toolkit, crane-shot, dolly-rotate, dynamic-full-loop, image-to-3d,
  multi-image-to-3d, perfect-loop, polyhaven-hdri-showcase,
  polyhaven-material-swap, polyhaven-scene-builder, polyhaven-studio-setup,
  polyhaven-texture-apply, product-polish, slow-zoom, threejs-export, turntable

### MCP sunucusu (`.mcp.json`)

- **blender-mcp** — `uvx blender-mcp` ile başlar; Claude'un Blender'ı
  uzaktan kontrol etmesini sağlar.

## Yeni bilgisayarda gereken ön koşullar

Blender yetenekleri için makinede şunlar kurulu olmalı:

1. **Blender** (4.x/5.x) + [blender-mcp addon](https://github.com/ahujasid/blender-mcp)
   (Blender içinde addon'u kur ve "Connect to Claude" de)
2. **uv** (`uvx` komutu için): `curl -LsSf https://astral.sh/uv/install.sh | sh`
3. kevinbadi skill'leri için ayrıca: Meshy API anahtarı ve `ffmpeg`

## Elle kurulum gerektirenler

- **OpenMontage** ([calesthio/OpenMontage](https://github.com/calesthio/OpenMontage)) —
  plugin değil, bağımsız bir projedir; ayrı klonlanır:
  ```bash
  git clone https://github.com/calesthio/OpenMontage.git
  cd OpenMontage
  make setup
  ```
  Sonra projeyi Claude Code ile aç. (Python 3, Node ve ffmpeg gerekir.)

## Hesaba bağlı olanlar (kurulum gerekmez)

claude.ai hesabında etkin olan skill'ler her cihazda otomatik gelir:
docx, pdf, pptx, xlsx, skill-creator, morning.
