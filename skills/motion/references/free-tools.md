# Free tools and their licences

matchcut stays free: MIT code, OFL fonts, public-domain data. Check a licence before adding anything to a film or
to the repo.

| Tool | Licence | Use |
|---|---|---|
| matchcut | MIT | this engine, CLI, checks and skills |
| [@napi-rs/canvas](https://github.com/Brooooooklyn/canvas) | MIT | the Node renderer's canvas |
| [FFmpeg](https://ffmpeg.org/legal.html) | LGPL or GPL by build | encoding, mastering, QA; matchcut calls the system `ffmpeg` and bundles none |
| [Remotion](https://www.remotion.dev/docs/license/faq) | free for individuals and teams of up to 3; company licence above that | optional renderer and studio for the same shots |
| [Space Mono](https://github.com/googlefonts/spacemono) | OFL 1.1 | bundled; the ASCII glyph table is measured from it |
| [HyperFrames](https://github.com/heygen-com/hyperframes) | Apache-2.0 | HTML to video for agents; a good reference, a different approach |
| Natural Earth | public domain | coastlines if a film needs a real map |
| Blue noise textures by Moments in Graphics | CC0 | dither masks |

## Keep out of matchcut

| Tool | Licence | Why |
|---|---|---|
| LYGIA | noncommercial unless licensed | shader functions cannot ship in an MIT package |
| Strudel, essentia.js | AGPL | would bind every film's code to the AGPL |
| ffmpeg-static | GPL binaries | bundling GPL builds changes what users must ship; use the system ffmpeg |
| any brand's logo or font you were not given | the brand's | read the brand with `brand-kit`; never copy assets into the repo |
