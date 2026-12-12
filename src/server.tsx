import { defineServerEntry } from "@pajecawav/yamf/server";

export default defineServerEntry({
	head: () => {
		return {
			htmlAttrs: {
				lang: "en",
			},
			meta: [
				// Re-asserted here: unhead's own viewport default wins over the
				// template's tag and drops viewport-fit=cover (needed for the
				// safe-area padding on notched devices)
				{
					name: "viewport",
					content: "width=device-width, initial-scale=1.0, viewport-fit=cover",
				},
			],
		};
	},
});
