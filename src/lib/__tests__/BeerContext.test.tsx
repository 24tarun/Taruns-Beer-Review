import React, { ReactNode } from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { BeerProvider, useBeer } from '@/lib/BeerContext';

// Mocks
vi.mock('firebase/firestore', () => {
	const onSnapshot = vi.fn();
	const collection = vi.fn();
	const orderBy = vi.fn();
	const query = vi.fn();
	return { onSnapshot, collection, orderBy, query };
});

vi.mock('@/app/actions', async () => {
	return await import('@/__mocks__/app/actions');
});

vi.mock('@/lib/firebase', async () => {
	return await import('@/__mocks__/firebase');
});

// Import mocked modules after vi.mock declarations
import * as firestore from 'firebase/firestore';
import * as actions from '@/app/actions';

// Helper to render provider and hook
function renderProvider() {
	const wrapper = ({ children }: { children: ReactNode }) => (
		<BeerProvider>{children}</BeerProvider>
	);
	const { result, unmount } = renderHook(() => useBeer(), { wrapper });
	return { result, unmount };
}

describe('BeerProvider', () => {
	beforeEach(() => {
		vi.useFakeTimers();
		vi.clearAllMocks();
		// Default fetch response: not admin
		( global.fetch as any ).mockResolvedValue({ ok: true, json: async () => ({ isAdmin: false }) });
		// Default onSnapshot: immediately call success with empty list and return unsubscribe
		(firestore.onSnapshot as unknown as ReturnType<typeof vi.fn>).mockImplementation((_q: any, onNext: any, _onError?: any) => {
			onNext({ docs: [] });
			return vi.fn();
		});
	});

	afterEach(() => {
		vi.useRealTimers();
	});

	it('populates beers from Firestore and toggles loading', async () => {
		const unsubscribe = vi.fn();
		(firestore.onSnapshot as unknown as ReturnType<typeof vi.fn>).mockImplementation((_q: any, onNext: any) => {
			onNext({ docs: [{ id: '1', data: () => ({ name: 'IPA', date: '2024-01-01' }) }] });
			return unsubscribe;
		});
		const { result } = renderProvider();
		expect(result.current.loading).toBe(false);
		expect(result.current.beers).toEqual([{ id: '1', name: 'IPA', date: '2024-01-01' }]);
	});

	it('sanitizes Firestore timestamps', () => {
		const ts = { seconds: 1700000000, nanoseconds: 0 };
		(firestore.onSnapshot as unknown as ReturnType<typeof vi.fn>).mockImplementation((_q: any, onNext: any) => {
			onNext({ docs: [{ id: '1', data: () => ({ date: ts }) }] });
			return vi.fn();
		});
		const { result } = renderProvider();
		expect(typeof result.current.beers[0].date).toBe('string');
	});

	it('handles Firestore error by toasting', () => {
		const toast = vi.fn();
		vi.doMock('@/hooks/use-toast', () => ({ useToast: () => ({ toast }) }));
		(firestore.onSnapshot as unknown as ReturnType<typeof vi.fn>).mockImplementation((_q: any, _onNext: any, onError: any) => {
			onError(new Error('fail'));
			return vi.fn();
		});
		renderProvider();
		expect(toast).toHaveBeenCalled();
	});

	it('addBeer without image calls action with undefined buffer', async () => {
		const { result } = renderProvider();
		await act(async () => {
			await result.current.addBeer({ name: 'Stout', brewery: 'B', style: 'S', abv: 5, date: '2024-01-01', rating: 4, price: 10 });
		});
		expect(actions.addBeerAction).toHaveBeenCalledWith(expect.any(Object), undefined);
	});

	it('addBeer with image passes arrayBuffer', async () => {
		const { result } = renderProvider();
		const file = new File(['img'], 'a.png');
		const spy = vi.spyOn(file, 'arrayBuffer');
		await act(async () => {
			await result.current.addBeer({ name: 'Lager', brewery: 'B', style: 'S', abv: 5, date: '2024-01-02', rating: 3, price: 8 }, file);
		});
		expect(spy).toHaveBeenCalled();
		expect(actions.addBeerAction).toHaveBeenCalledWith(expect.any(Object), expect.any(ArrayBuffer));
	});

	it('updateBeer with and without image', async () => {
		const { result } = renderProvider();
		const beer = { id: '1', name: 'IPA', brewery: 'B', style: 'IPA', abv: 6, date: '2024-01-01' } as any;
		await act(async () => {
			await result.current.updateBeer(beer);
		});
		expect(actions.updateBeerAction).toHaveBeenCalledWith(beer, undefined);

		const file = new File(['img'], 'b.png');
		const spy = vi.spyOn(file, 'arrayBuffer');
		await act(async () => {
			await result.current.updateBeer(beer, file);
		});
		expect(spy).toHaveBeenCalled();
		expect(actions.updateBeerAction).toHaveBeenCalledWith(beer, expect.any(ArrayBuffer));
	});

	it('removeBeer calls action', async () => {
		const { result } = renderProvider();
		const beer = { id: '1' } as any;
		await act(async () => {
			await result.current.removeBeer(beer);
		});
		expect(actions.removeBeerAction).toHaveBeenCalledWith(beer);
	});

	it('admin session: sets and clears isAdmin from /api/check-session', async () => {
		(global.fetch as any).mockResolvedValueOnce({ ok: true, json: async () => ({ isAdmin: true }) });
		const { result } = renderProvider();
		expect(result.current.isAdmin).toBe(true);
		(global.fetch as any).mockResolvedValueOnce({ ok: true, json: async () => ({ isAdmin: false }) });
		vi.advanceTimersByTime(10_000);
		expect(result.current.isAdmin).toBe(false);
	});

	it('admin clears on beforeunload and pagehide', () => {
		(global.fetch as any).mockResolvedValue({ ok: true, json: async () => ({ isAdmin: true }) });
		const { result } = renderProvider();
		expect(result.current.isAdmin).toBe(true);
		window.dispatchEvent(new Event('beforeunload'));
		expect(result.current.isAdmin).toBe(false);
		(result.current.setIsAdmin as any)(true);
		window.dispatchEvent(new Event('pagehide'));
		expect(result.current.isAdmin).toBe(false);
	});

	it('logs out after inactivity (10 minutes)', () => {
		(global.fetch as any).mockResolvedValue({ ok: true, json: async () => ({ isAdmin: true }) });
		const { result } = renderProvider();
		expect(result.current.isAdmin).toBe(true);
		vi.advanceTimersByTime(10 * 60 * 1000);
		expect(result.current.isAdmin).toBe(false);
	});

	it('allows updating searchTerm and sortBy', () => {
		const { result } = renderProvider();
		act(() => result.current.setSearchTerm('ipa'));
		expect(result.current.searchTerm).toBe('ipa');
		act(() => result.current.setSortBy({ value: 'createdAt', direction: 'asc' }));
		expect(result.current.sortBy).toEqual({ value: 'createdAt', direction: 'asc' });
	});

	it('cleans up Firestore subscription on unmount', () => {
		const unsubscribe = vi.fn();
		(firestore.onSnapshot as unknown as ReturnType<typeof vi.fn>).mockImplementation((_q: any, _onNext: any) => unsubscribe);
		const { unmount } = renderProvider();
		unmount();
		expect(unsubscribe).toHaveBeenCalledTimes(1);
	});
});
