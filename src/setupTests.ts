import '@testing-library/jest-dom/vitest';
import { vi } from 'vitest';

// Default mock for fetch; individual tests can override per call
if (!globalThis.fetch) {
	(globalThis as any).fetch = vi.fn();
} else {
	vi.spyOn(globalThis, 'fetch');
}

// Mock useToast to capture destructive toasts
vi.mock('@/hooks/use-toast', () => {
	return {
		useToast: () => ({ toast: vi.fn() }),
	};
});

// Provide minimal window APIs used by BeerProvider
if (!(window as any).navigator) {
	(Object.assign(window, { navigator: {} }));
}

// jsdom lacks sendBeacon; provide stub
(window.navigator as any).sendBeacon = vi.fn();

// Ensure beforeunload/pagehide listeners exist
// (jsdom provides addEventListener; nothing else needed)

// Fake timers can be enabled in each test with vi.useFakeTimers()
