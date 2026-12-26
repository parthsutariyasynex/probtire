// Below lg a table with this class turns each row into a labelled card (td[data-label]) so nothing scrolls sideways.
// Same rules as btaccount/BtUi STACK, written out with max-lg so Tailwind sees the full class names.
export const STACK_LG = [
    "max-lg:block max-lg:border-0",
    "max-lg:[&_thead]:hidden max-lg:[&_tbody]:block",
    "max-lg:[&_tr]:block max-lg:[&_tbody>tr]:mx-3 max-lg:[&_tbody>tr]:my-3 max-lg:[&_tbody>tr]:rounded-lg max-lg:[&_tbody>tr]:border max-lg:[&_tbody>tr]:border-gray-200 max-lg:[&_tbody>tr]:bg-white max-lg:[&_tbody>tr]:px-3 max-lg:[&_tbody>tr]:py-1",
    "max-lg:[&_td]:flex max-lg:[&_td]:items-center max-lg:[&_td]:justify-between max-lg:[&_td]:gap-4 max-lg:[&_td]:!border-0 max-lg:[&_td]:border-b max-lg:[&_td]:!px-0 max-lg:[&_td]:!py-2 max-lg:[&_td]:!text-end max-lg:[&_td]:whitespace-normal max-lg:[&_td]:break-words",
    "max-lg:[&_td]:!max-w-none max-lg:[&_td[data-block]]:!flex-col max-lg:[&_td[data-block]]:!items-start max-lg:[&_td[data-block]]:!gap-1 max-lg:[&_td[data-block]]:!text-start",
    "max-lg:[&_td:not(:last-child)]:!border-b max-lg:[&_td:not(:last-child)]:!border-gray-100",
    "max-lg:[&_td[data-label]]:before:content-[attr(data-label)] max-lg:[&_td[data-label]]:before:shrink-0 max-lg:[&_td[data-label]]:before:text-start max-lg:[&_td[data-label]]:before:text-label max-lg:[&_td[data-label]]:before:font-bold max-lg:[&_td[data-label]]:before:uppercase max-lg:[&_td[data-label]]:before:tracking-wider max-lg:[&_td[data-label]]:before:text-gray-500",
].join(" ");
