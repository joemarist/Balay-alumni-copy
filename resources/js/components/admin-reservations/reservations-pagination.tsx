import type { ReservationPaginator } from './types';

type Props = {
    paginator: ReservationPaginator;
    onNavigate: (url: string | null) => void;
};

const buttonClass =
    'cursor-pointer rounded-xl border border-neutral-200 bg-white px-3.5 py-2 text-xs font-semibold text-neutral-700 hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-300';

export function ReservationsPagination({ paginator, onNavigate }: Props) {
    return (
        <div className="flex items-center justify-between text-xs text-neutral-500 dark:text-neutral-400">
            <p>
                {paginator.total === 0
                    ? 'No results'
                    : `Showing ${paginator.from} to ${paginator.to} of ${paginator.total}`}
            </p>
            <div className="flex gap-2">
                <button
                    type="button"
                    disabled={!paginator.prev_page_url}
                    onClick={() => onNavigate(paginator.prev_page_url)}
                    className={buttonClass}
                >
                    Previous
                </button>
                <button
                    type="button"
                    disabled={!paginator.next_page_url}
                    onClick={() => onNavigate(paginator.next_page_url)}
                    className={buttonClass}
                >
                    Next
                </button>
            </div>
        </div>
    );
}
