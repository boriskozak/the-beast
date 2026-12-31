// test only: this headless browser cannot present a WebGPU canvas, so give the page a plain texture and copy it onto a 2D canvas for pictures
(() => {
  const gc = HTMLCanvasElement.prototype.getContext,
    GP = (window.GP = []);
  let n = 0;
  window.GPUERR = [];
  if (!window.GPUAdapter) return;
  const rd = GPUAdapter.prototype.requestDevice;
  GPUAdapter.prototype.requestDevice = async function (...a) {
    const d = await rd.apply(this, a);
    d.lost.then(i => console.log('LOST', i.reason, i.message));
    d.addEventListener('uncapturederror', e => {
      if (n++ < 25) console.log('GPUERR', e.error.message.slice(0, 1500));
    });
    return d;
  };
  HTMLCanvasElement.prototype.getContext = function (k, ...a) {
    if (k !== 'webgpu') return gc.call(this, k, ...a);
    const cv = this;
    let cfg, T, w, h;
    return (
      this._g ||
      (this._g = {
        canvas: cv,
        configure(c) {
          cfg = c;
          T = null;
        },
        unconfigure() {},
        getConfiguration: () => cfg,
        getCurrentTexture() {
          if (!T || w !== cv.width || h !== cv.height) {
            w = cv.width;
            h = cv.height;
            T = cfg.device.createTexture({
              size: [w, h],
              format: cfg.format,
              usage:
                GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.COPY_SRC | GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST,
            });
          }
          return T;
        },
        async read() {
          const d = cfg.device,
            b = Math.ceil((w * 4) / 256) * 256,
            B = d.createBuffer({ size: b * h, usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ }),
            e = d.createCommandEncoder(),
            W = w,
            H = h,
            F = cfg.format;
          e.copyTextureToBuffer({ texture: T }, { buffer: B, bytesPerRow: b }, [w, h]);
          d.queue.submit([e.finish()]);
          await B.mapAsync(1);
          const s = new Uint8Array(B.getMappedRange()),
            o = new ImageData(W, H);
          for (let y = 0; y < H; y++)
            for (let x = 0; x < W; x++) {
              const i = y * b + x * 4,
                j = (y * W + x) * 4,
                q = F[0] === 'b';
              o.data[j] = s[i + (q ? 2 : 0)];
              o.data[j + 1] = s[i + 1];
              o.data[j + 2] = s[i + (q ? 0 : 2)];
              o.data[j + 3] = 255;
            }
          const c = document.createElement('canvas');
          c.width = W;
          c.height = H;
          gc.call(c, '2d').putImageData(o, 0, 0);
          return c;
        },
      })
    );
  };
  const di = CanvasRenderingContext2D.prototype.drawImage;
  CanvasRenderingContext2D.prototype.drawImage = function (s, ...a) {
    if (!s?._g) return di.call(this, s, ...a);
    const f = this;
    s._g.read().then(
      c => {
        (window.PORT = window.PORT || []).push(c);
        return di.call(f, c, ...a);
      },
      e => console.log('read', e.message),
    );
  };
  window.SHOW = async () => {
    const c = document.getElementById('c');
    if (!c._g) return;
    const o = await c._g.read();
    document.getElementById('shot')?.remove();
    o.id = 'shot';
    o.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none';
    c.after(o);
  };
})();
