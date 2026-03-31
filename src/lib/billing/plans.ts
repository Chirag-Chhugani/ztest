export type PrepaidPlan = {
    name: string;
    size: number | null;
    price: number | null;
    tagLine: string;
    isCustom?: boolean
};

export const prepaidPlans: PrepaidPlan[] = [
    { name: "Basic", size: 1, price: 599, tagLine: "Perfect for individuals" },
    { name: "Standard", size: 5, price: 2970, tagLine: "Great for small teams" },
    { name: "Pro", size: 10, price: 5880, tagLine: "For growing businesses" },
    {
        name: "Business",
        size: 25,
        price: 14550,
        tagLine: "Scale with confidence",
    },
    {
        name: "Enterprise",
        size: 50,
        price: 28800,
        tagLine: "For Large Organizations",
    },
    {
        name: "Enterprise +",
        size: 100,
        price: 57000,
        tagLine: "Ultimate enterprise solution",
    },
    {
        name: "Need A Custom Plan?",
        size: null,
        price: null,
        tagLine: "Tailored to your needs",
        isCustom: true,
    },
];

