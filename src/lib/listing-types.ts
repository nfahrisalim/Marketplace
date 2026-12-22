export const LISTING_TYPES = [
  {
    id: "item",
    name: "Item for sale",
    description: "Create a single listing for one or more items to sell.",
    href: "/create/item",
  },
  {
    id: "multiple",
    name: "Create multiple listings",
    description: "Publish several listings, one after another.",
    href: "/create/item?multiple=1",
  },
  {
    id: "vehicle",
    name: "Vehicle for sale",
    description: "Sell a car, truck or other type of vehicle.",
    href: "/create/item?category=vehicles",
  },
  {
    id: "home",
    name: "Home for sale or rent",
    description: "List a house or apartment for sale or rent.",
    href: "/create/item?category=property-rentals",
  },
] as const;
