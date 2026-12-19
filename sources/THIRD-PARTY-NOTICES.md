# Third-party notices

The plugin's admin panel bundle (`assets/admin-spa/admin-spa.js`) includes the following
third-party code. All of it is MIT-licensed, which is compatible with GPL-2.0-or-later.
React and ReactDOM are **not** included: the panel uses the copy that WordPress core loads
(`wp.element`, handles `react`, `react-dom`, `react-jsx-runtime`).

| Package | Version | Copyright | Source |
|---|---|---|---|
| @tanstack/react-query | 5.95.2 | Tanner Linsley | https://github.com/TanStack/query |
| @tanstack/query-core | 5.95.2 | Tanner Linsley | https://github.com/TanStack/query |
| zod | 3.25.76 | Colin McDonnell | https://github.com/colinhacks/zod |
| tailwindcss (generated CSS: preflight and utilities) | 3.4.19 | Tailwind Labs, Inc. | https://github.com/tailwindlabs/tailwindcss |
| vite (small runtime helpers) | 5.4.21 | VoidZero Inc. and Vite contributors | https://github.com/vitejs/vite |

`assets/js/checkout-tools.iife.js` contains no third-party code.

## MIT License (applies to each package above, with its own copyright holder)

Permission is hereby granted, free of charge, to any person obtaining a copy of this software
and associated documentation files (the "Software"), to deal in the Software without
restriction, including without limitation the rights to use, copy, modify, merge, publish,
distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the
Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or
substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING
BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND
NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM,
DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
