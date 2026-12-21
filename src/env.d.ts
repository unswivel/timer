interface Window {
	/** Defined by components/ThemeInit.astro. */
	appearance: {
		set(change: { theme?: string; mode?: string }): void;
	};
}
