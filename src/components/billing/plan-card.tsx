import { PrepaidPlan } from "@/lib/billing/plans";
import {
    BriefcaseBusiness,
    Building2,
    Crown,
    Database,
    Globe2,
    UserRound,
    Users,
    Sparkles,
    ArrowRight,
    Headset ,
} from "lucide-react";
import { Card, CardContent, CardFooter, CardHeader } from "../ui/card";
import { cn } from "@/lib/utils";
import { Button } from "../ui/button";
import { Badge } from "../ui/badge";

type PlanCardProps = {
    plan: PrepaidPlan;
    onSelect?: (plan: PrepaidPlan) => void;
    buttonLabel?: string;
    isPopular?: boolean;
    isRecommended?: boolean;
};

const planConfig: Record<PrepaidPlan["name"], {
    icon: React.ReactNode;
    gradient: string;
    iconBg: string;
    borderColor: string;
}> = {
    Basic: {
        icon: <UserRound className="h-6 w-6 text-blue-600 fill-none" aria-hidden="true" />,
        gradient: "from-blue-50 to-blue-100/50",
        iconBg: "bg-blue-100",
        borderColor: "border-blue-200",
    },
    Standard: {
        icon: <Users className="h-6 w-6 text-purple-600 fill-none" aria-hidden="true" />,
        gradient: "from-purple-50 to-purple-100/50",
        iconBg: "bg-purple-100",
        borderColor: "border-purple-200",
    },
    Pro: {
        icon: <BriefcaseBusiness className="h-6 w-6 text-pink-600 fill-none" aria-hidden="true" />,
        gradient: "from-pink-50 to-pink-100/50",
        iconBg: "bg-pink-100",
        borderColor: "border-pink-200",
    },
    Business: {
        icon: <Building2 className="h-6 w-6 text-emerald-600" aria-hidden="true" />,
        gradient: "from-emerald-50 to-emerald-100/50",
        iconBg: "bg-emerald-100",
        borderColor: "border-emerald-200",
    },
    Enterprise: {
        icon: <Globe2 className="h-6 w-6 text-orange-600" aria-hidden="true" />,
        gradient: "from-orange-50 to-orange-100/50",
        iconBg: "bg-orange-100",
        borderColor: "border-orange-200",
    },
    "Enterprise +": {
        icon: <Crown className="h-6 w-6 text-red-600" aria-hidden="true" />,
        gradient: "from-red-50 to-red-100/50",
        iconBg: "bg-red-100",
        borderColor: "border-red-200",
    },
    "Need A Custom Plan?": {
    icon: <Headset  className="h-6 w-6 text-indigo-600" aria-hidden="true" />,
    gradient: "from-indigo-50 to-indigo-100/50",
    iconBg: "bg-indigo-100",
    borderColor: "border-indigo-200",
},
};


export default function PlanCard({
    plan,
    onSelect,
    buttonLabel,
    isPopular = false,
    isRecommended = false,
}: PlanCardProps) {
    const storage = plan.size ? `${plan.size} TB` : "Custom Storage";
    const config = planConfig[plan.name];
    const label = buttonLabel ?? (plan.isCustom ? "Request Custom Plan" : `Get ${plan.name}`);

    return (
        <Card
            className={cn(
                "group relative flex h-full flex-col overflow-hidden py-0 border-2 bg-white shadow-md transition-all duration-300 hover:-translate-y-2 hover:shadow-2xl",
                config.borderColor,
                isPopular && "border-violet-500 ring-2 ring-violet-500 ring-offset-2"
            )}
        >
            {/* Popular/Recommended Badge */}
            {(isPopular || isRecommended) && (
                <div className="absolute right-4 top-4 z-10">
                    <Badge className="bg-linear-to-r from-violet-600 to-violet-700 text-white shadow-lg">
                        <Sparkles className="mr-1 h-3 w-3" />
                        {isPopular ? "MOST POPULAR" : "RECOMMENDED"}
                    </Badge>
                </div>
            )}

            {/* Header with Gradient Background */}
            <CardHeader className={cn("space-y-4 pb-2 bg-linear-to-br", config.gradient)}>
                <div className="flex items-start justify-between mt-4">
                    <div className="flex-1">
                        <h3 className="text-lg sm:text-xl md:text-2xl font-bold text-[#23272E]">
                            {plan.name}
                        </h3>
                        <p className="mt-1 text-sm sm:text-base font-medium text-gray-600">
                            {plan.tagLine}
                        </p>
                    </div>
                    <div className={cn(
                        "flex h-14 w-14 items-center justify-center rounded-xl shadow-sm transition-transform group-hover:scale-110",
                        config.iconBg
                    )}>
                        {config.icon}
                    </div>
                </div>
            </CardHeader>

            {/* Pricing Section */}
            <CardContent className="flex-1 space-y-6 pt-3">
                <div className="space-y-3">
                    {plan.isCustom ? (
                        <div className="space-y-2 mt-2">
                            <span className="text-xl font-semibold text-slate-900">
                                Get a quote tailored to your requirements
                            </span>
                        </div>
                    ) : (
                        <div className="flex items-baseline gap-1">
                            <span className="text-4xl font-bold text-slate-900">
                                ₹{plan.price?.toLocaleString()}
                            </span>
                            <span className="text-sm sm:text-base font-medium text-gray-600">
                                / month
                            </span>
                        </div>
                    )}
                    <div className="flex items-center gap-2 rounded-lg bg-slate-50 px-3 py-3">
                        <Database className="h-5 w-5 text-violet-600" aria-hidden="true" />
                        <span className="text-lg sm:text-xl md:text-2xl font-semibold text-[#23272E]">{storage}</span>
                        {plan.size && <span className="text-sm sm:text-base font-medium text-gray-600">Storage</span>}
                    </div>
                    {!plan.isCustom && (
                        <p className="text-sm sm:text-base font-medium text-gray-600">
                            Billed monthly • Prepaid plan
                        </p>
                    )}
                </div>
            </CardContent>

            {/* Footer with CTA Button */}
            <CardFooter className="border-t bg-slate-50/50 pt-6 mb-6">
                <Button
                    type="button"
                    className={cn(
                        "cursor-pointer group/btn relative w-full overflow-hidden font-semibold transition-all hover:scale-105",
                        isPopular 
                            ? "bg-linear-to-r from-violet-600 to-violet-700 hover:from-violet-700 hover:to-violet-800" 
                            : "bg-slate-900 hover:bg-slate-800"
                    )}
                    size="lg"
                    onClick={() => onSelect?.(plan)}
                >
                    <span className="relative z-10 flex items-center justify-center gap-2">
                        {label}
                        <ArrowRight className="h-4 w-4 transition-transform group-hover/btn:translate-x-1" />
                    </span>
                    <div className="absolute inset-0 -z-0 bg-linear-to-r from-white/0 via-white/10 to-white/0 opacity-0 transition-opacity group-hover/btn:opacity-100" />
                </Button>
            </CardFooter>

            {/* Decorative Corner Element */}
            <div className={cn(
                "absolute right-0 top-0 h-24 w-24 translate-x-8 -translate-y-8 rounded-full opacity-20 blur-2xl transition-opacity group-hover:opacity-30",
                config.iconBg
            )} />
        </Card>
    );
}