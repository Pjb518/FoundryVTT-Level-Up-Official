// Draws on the NVIDIA GPU, PW_CPU=1 goes back to software drawing
export const launchOptions = process.env.PW_CPU
	? {}
	: {
			args: ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=gl-egl'],
			env: {
				...process.env,
				__NV_PRIME_RENDER_OFFLOAD: '1',
				__EGL_VENDOR_LIBRARY_FILENAMES: '/usr/share/glvnd/egl_vendor.d/10_nvidia.json',
			},
		};
