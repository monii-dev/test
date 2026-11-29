ARCADE local vendor libraries (pinned versions)

Required before deployment:
  three.min.js       Three.js 0.160.0 (MIT)
  qrcode.min.js      qrcodejs 1.0.0 (MIT)

Run install-libraries.cmd (Windows) in the extracted ARCADE root to fetch these
exact packages and their licenses into this folder. Or manually download:
https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.min.js
https://cdn.jsdelivr.net/npm/qrcodejs@1.0.0/qrcode.min.js

The game does NOT fall back to a CDN. The original library files could not be
retrieved in the build environment. Deploy the downloaded files with this folder.
