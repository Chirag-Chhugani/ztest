"use client";

import React, { useEffect, useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Country, State, City } from "country-state-city";
import { AlertCircle, ArrowLeft, ArrowRight, Loader2, Check, User, Building2, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
    Card,
    CardContent,
} from "@/components/ui/card";
import {
    Form,
    FormControl,
    FormField,
    FormItem,
    FormLabel,
    FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "sonner";
import {
    createBillingProfile,
    updateBillingProfile,
    type BillingProfileForm,
} from "@/lib/services/billing-service";
import type { PrepaidPlan } from "@/lib/billing/plans";

type SelectedPlan = Pick<PrepaidPlan, "name" | "size" | "price">;

type BillingProfileClientProps = {
    initialPlan: SelectedPlan;
    existingProfile?: BillingProfileForm | null;
    userEmail?: string;
};

const profileSchema = z.object({
    firstname: z.string().min(1, "First name is required"),
    lastname: z.string().min(1, "Last name is required"),
    email: z.string().email("Enter a valid billing email"),
    contact_no: z.string()
        .regex(/^[0-9]+$/, "Phone number must contain only digits")
        .min(7, "Phone number must be at least 7 digits")
        .max(15, "Phone number must not exceed 15 digits"),
    address_line_1: z.string().min(3, "Street address is required"),
    city: z.string().min(1, "City is required"),
    state: z.string().min(1, "State/Province is required"),
    zip_code: z.string().min(3, "Postal code is required"),
    country: z.string().min(1, "Country is required"),
    companyName: z.string().optional(),
    gst_number: z.string().optional(),
});

type ProfileValues = z.infer<typeof profileSchema>;

const mapProfileToForm = (
    profile: BillingProfileForm,
    emailOverride?: string,
): Partial<ProfileValues> => ({
    firstname: profile.firstname,
    lastname: profile.lastname,
    email: emailOverride ?? profile.email,
    contact_no: profile.contact_no,
    address_line_1: profile.address_line_1,
    city: profile.city,
    state: profile.state,
    zip_code: profile.zip_code,
    country: profile.country,
    companyName: profile.companyName ?? "",
    gst_number: profile.gst_number ?? "",
});


export function BillingProfileClient({
    initialPlan,
    existingProfile,
    userEmail,
}: BillingProfileClientProps) {
    const router = useRouter();

    const [submitting, setSubmitting] = useState(false);
    const [showCompanyInfo, setShowCompanyInfo] = useState(false);
    const [error, setError] = useState<string | null>(null);

    // Autocomplete states
    const [countrySearch, setCountrySearch] = useState("");
    const [stateSearch, setStateSearch] = useState("");
    const [citySearch, setCitySearch] = useState("");
    const [selectedCountryCode, setSelectedCountryCode] = useState<string | null>(null);
    const [selectedStateCode, setSelectedStateCode] = useState<string | null>(null);
    const [showCountrySuggestions, setShowCountrySuggestions] = useState(false);
    const [showStateSuggestions, setShowStateSuggestions] = useState(false);
    const [showCitySuggestions, setShowCitySuggestions] = useState(false);
    const [focusedCountryIndex, setFocusedCountryIndex] = useState(-1);
    const [focusedStateIndex, setFocusedStateIndex] = useState(-1);
    const [focusedCityIndex, setFocusedCityIndex] = useState(-1);

    const form = useForm<ProfileValues>({
        resolver: zodResolver(profileSchema),
        defaultValues: {
            firstname: "",
            lastname: "",
            email: userEmail ?? "",
            contact_no: "",
            address_line_1: "",
            city: "",
            state: "",
            zip_code: "",
            country: "",
            companyName: "",
            gst_number: "",
        },
    });

    useEffect(() => {
        if (existingProfile) {
            form.reset({
                ...mapProfileToForm(existingProfile, userEmail),
            });
            // Show company info section if there's existing company data
            if (existingProfile.companyName || existingProfile.gst_number) {
                setShowCompanyInfo(true);
            }

            // Find and set country code
            let countryCode: string | null = null;
            if (existingProfile.country) {
                const country = Country.getAllCountries().find(c => c.name === existingProfile.country);
                if (country) {
                    countryCode = country.isoCode;
                    setSelectedCountryCode(countryCode);
                    setCountrySearch(existingProfile.country);
                }
            }

            // Find and set state code (using the countryCode we just found)
            let stateCode: string | null = null;
            if (existingProfile.state && countryCode) {
                const state = State.getStatesOfCountry(countryCode).find(s => s.name === existingProfile.state);
                if (state) {
                    stateCode = state.isoCode;
                    setSelectedStateCode(stateCode);
                    setStateSearch(existingProfile.state);
                }
            }

            // Set city search
            if (existingProfile.city) {
                setCitySearch(existingProfile.city);
            }
        }
    }, [existingProfile, form, userEmail]);

    // Filtered suggestions
    const filteredCountries = useMemo(() => {
        if (!countrySearch) return [];
        return Country.getAllCountries()
            .filter(country =>
                country.name.toLowerCase().includes(countrySearch.toLowerCase())
            )
            .slice(0, 10); // Limit to 10 suggestions
    }, [countrySearch]);

    const filteredStates = useMemo(() => {
        if (!selectedCountryCode || !stateSearch) return [];
        return State.getStatesOfCountry(selectedCountryCode)
            .filter(state =>
                state.name.toLowerCase().includes(stateSearch.toLowerCase())
            )
            .slice(0, 10);
    }, [selectedCountryCode, stateSearch]);

    const filteredCities = useMemo(() => {
        if (!selectedCountryCode || !selectedStateCode || !citySearch) return [];
        return City.getCitiesOfState(selectedCountryCode, selectedStateCode)
            .filter(city =>
                city.name.toLowerCase().includes(citySearch.toLowerCase())
            )
            .slice(0, 10);
    }, [selectedCountryCode, selectedStateCode, citySearch]);

    const handleSubmitProfile = async (values: ProfileValues) => {
        setSubmitting(true);
        setError(null);

        try {
            const payload: BillingProfileForm = {
                firstname: values.firstname,
                lastname: values.lastname,
                email: values.email,
                contact_no: values.contact_no,
                address_line_1: values.address_line_1,
                city: values.city,
                state: values.state,
                zip_code: values.zip_code,
                country: values.country,
                companyName: values.companyName,
                gst_number: values.gst_number,
                prepaid: true,
            };

            // Use PATCH for updates, POST for new profiles
            if (existingProfile) {
                await updateBillingProfile(payload);
                toast.success("Billing profile updated successfully!");
            } else {
                await createBillingProfile(payload);
                toast.success("Billing profile created successfully!");
            }

            const params = new URLSearchParams({
                name: initialPlan.name,
            });
            router.push(`/billing/checkout?${params.toString()}`);
        } catch (err) {
            const message =
                err instanceof Error
                    ? err.message
                    : "Unable to save billing profile.";
            setError(message);
            toast.error(message);
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="mx-auto flex min-h-screen w-full max-w-8xl items-center justify-center px-4 py-8 md:py-12">
            <Card className="w-full max-w-2xl shadow-lg">
                <CardContent className="p-8 md:p-12">
                    {/* Progress Indicator */}
                    <div className="mb-8 flex items-center justify-center">
                        <div className="flex items-center gap-4">
                            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-violet-600 text-white">
                                <Check className="h-5 w-5" />
                            </div>
                            <div className="h-0.5 w-16 bg-violet-600"></div>
                            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-violet-600 text-white font-semibold">
                                2
                            </div>
                            <div className="h-0.5 w-16 bg-slate-300"></div>
                            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-300 text-slate-600 font-semibold">
                                3
                            </div>
                        </div>
                    </div>

                    {/* Header */}
                    <div className="mb-8 text-center">
                        <h1 className="text-2xl font-bold text-slate-900">
                            Complete Your Billing Profile
                        </h1>
                        <p className="mt-2 text-sm text-slate-600">
                            Please provide your billing information to proceed with the checkout
                        </p>
                    </div>

                    {error && (
                        <div className="mb-6 flex items-center gap-2 rounded-lg bg-red-50 p-3 text-sm text-red-600">
                            <AlertCircle className="h-4 w-4" />
                            {error}
                        </div>
                    )}

                    <Form {...form}>
                        <div className="space-y-8">
                            {/* Personal Information Section */}
                            <div className="space-y-4">
                                <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
                                    <User className="h-5 w-5 text-violet-600" />
                                    <h2 className="text-lg font-semibold text-slate-900">
                                        Personal Information
                                    </h2>
                                </div>

                                <div className="grid gap-4 md:grid-cols-2">
                                    <FormField
                                        control={form.control}
                                        name="firstname"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel className="text-slate-700">
                                                    First Name <span className="text-red-500">*</span>
                                                </FormLabel>
                                                <FormControl>
                                                    <Input
                                                        placeholder="John"
                                                        className="border-slate-300"
                                                        {...field}
                                                    />
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                    <FormField
                                        control={form.control}
                                        name="lastname"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel className="text-slate-700">
                                                    Last Name <span className="text-red-500">*</span>
                                                </FormLabel>
                                                <FormControl>
                                                    <Input
                                                        placeholder="Doe"
                                                        className="border-slate-300"
                                                        {...field}
                                                    />
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                </div>

                                <FormField
                                    control={form.control}
                                    name="email"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel className="text-slate-700">
                                                Email Address <span className="text-red-500">*</span>
                                            </FormLabel>
                                            <FormControl>
                                                <Input
                                                    type="email"
                                                    placeholder="john.doe@example.com"
                                                    className="border-slate-300 cursor-not-allowed bg-slate-100"
                                                    readOnly
                                                    {...field}
                                                />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />

                                <FormField
                                    control={form.control}
                                    name="contact_no"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel className="text-slate-700">
                                                Phone Number <span className="text-red-500">*</span>
                                            </FormLabel>
                                            <FormControl>
                                                <Input
                                                    placeholder="1234567890"
                                                    className="border-slate-300"
                                                    {...field}
                                                    type="tel"
                                                    maxLength={15}
                                                    onChange={(e) => {
                                                        // Only allow numbers
                                                        const value = e.target.value.replace(/[^0-9]/g, '');
                                                        field.onChange(value);
                                                    }}
                                                />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                            </div>

                            {/* Company Information Section */}
                            <div className="space-y-4">
                                <div className="flex items-center gap-3 border-b border-slate-200 pb-3">
                                    <div className="flex items-center gap-2 flex-1">
                                        <Building2 className="h-5 w-5 text-violet-600" />
                                        <h2 className="text-lg font-semibold text-slate-900">
                                            Company Information
                                        </h2>
                                        <span className="text-xs text-slate-500">(Optional)</span>
                                    </div>
                                    <div className="flex items-center space-x-2">
                                        <Checkbox
                                            id="show-company-info"
                                            checked={showCompanyInfo}
                                            onCheckedChange={(checked) => setShowCompanyInfo(checked === true)}
                                        />
                                        <label
                                            htmlFor="show-company-info"
                                            className="text-sm font-medium text-slate-700 cursor-pointer select-none"
                                        >
                                            Add company details
                                        </label>
                                    </div>
                                </div>

                                {showCompanyInfo && (
                                    <>
                                        <FormField
                                            control={form.control}
                                            name="companyName"
                                            render={({ field }) => (
                                                <FormItem>
                                                    <FormLabel className="text-slate-700">
                                                        Company Name
                                                    </FormLabel>
                                                    <FormControl>
                                                        <Input
                                                            placeholder="Acme Corporation"
                                                            className="border-slate-300"
                                                            {...field}
                                                        />
                                                    </FormControl>
                                                    <FormMessage />
                                                </FormItem>
                                            )}
                                        />

                                        <FormField
                                            control={form.control}
                                            name="gst_number"
                                            render={({ field }) => (
                                                <FormItem>
                                                    <FormLabel className="text-slate-700">
                                                        GSTIN / Tax ID (Optional)
                                                    </FormLabel>
                                                    <FormControl>
                                                        <Input
                                                            placeholder="Enter your GSTIN or Tax ID"
                                                            className="border-slate-300"
                                                            {...field}
                                                        />
                                                    </FormControl>
                                                    <FormMessage />
                                                </FormItem>
                                            )}
                                        />
                                    </>
                                )}
                            </div>

                            {/* Billing Address Section */}
                            <div className="space-y-4">
                                <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
                                    <MapPin className="h-5 w-5 text-violet-600" />
                                    <h2 className="text-lg font-semibold text-slate-900">
                                        Billing Address
                                    </h2>
                                </div>

                                <FormField
                                    control={form.control}
                                    name="country"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel className="text-slate-700">
                                                Country <span className="text-red-500">*</span>
                                            </FormLabel>
                                            <FormControl>
                                                <div className="relative">
                                                    <Input
                                                        placeholder="Enter country name..."
                                                        className="border-slate-300"
                                                        value={countrySearch}
                                                        onChange={(e) => {
                                                            setCountrySearch(e.target.value);
                                                            field.onChange(e.target.value);
                                                            setShowCountrySuggestions(true);
                                                            setFocusedCountryIndex(-1);
                                                            // Reset state and city when country changes
                                                            setStateSearch("");
                                                            setCitySearch("");
                                                            form.setValue("state", "");
                                                            form.setValue("city", "");
                                                            setSelectedCountryCode(null);
                                                            setSelectedStateCode(null);
                                                        }}
                                                        onKeyDown={(e) => {
                                                            if (!showCountrySuggestions || filteredCountries.length === 0) return;

                                                            if (e.key === "ArrowDown") {
                                                                e.preventDefault();
                                                                setFocusedCountryIndex(prev =>
                                                                    prev < filteredCountries.length - 1 ? prev + 1 : prev
                                                                );
                                                            } else if (e.key === "ArrowUp") {
                                                                e.preventDefault();
                                                                setFocusedCountryIndex(prev => prev > 0 ? prev - 1 : -1);
                                                            } else if (e.key === "Enter" && focusedCountryIndex >= 0) {
                                                                e.preventDefault();
                                                                const country = filteredCountries[focusedCountryIndex];
                                                                setCountrySearch(country.name);
                                                                field.onChange(country.name);
                                                                setSelectedCountryCode(country.isoCode);
                                                                setShowCountrySuggestions(false);
                                                                setFocusedCountryIndex(-1);
                                                            } else if (e.key === "Escape") {
                                                                setShowCountrySuggestions(false);
                                                                setFocusedCountryIndex(-1);
                                                            }
                                                        }}
                                                        onFocus={() => {
                                                            setShowCountrySuggestions(true);
                                                            setFocusedCountryIndex(-1);
                                                        }}
                                                        onBlur={() => setTimeout(() => setShowCountrySuggestions(false), 200)}
                                                    />
                                                    {showCountrySuggestions && filteredCountries.length > 0 && (
                                                        <div className="absolute z-50 w-full mt-1 bg-white border border-slate-300 rounded-md shadow-lg max-h-60 overflow-auto">
                                                            {filteredCountries.map((country, index) => (
                                                                <div
                                                                    key={country.isoCode}
                                                                    className={`px-3 py-2 cursor-pointer text-sm ${index === focusedCountryIndex
                                                                        ? 'bg-violet-100'
                                                                        : 'hover:bg-slate-100'
                                                                        }`}
                                                                    onMouseDown={(e) => {
                                                                        e.preventDefault();
                                                                        setCountrySearch(country.name);
                                                                        field.onChange(country.name);
                                                                        setSelectedCountryCode(country.isoCode);
                                                                        setShowCountrySuggestions(false);
                                                                    }}
                                                                    onMouseEnter={() => setFocusedCountryIndex(index)}
                                                                >
                                                                    {country.name}
                                                                </div>
                                                            ))}
                                                        </div>
                                                    )}
                                                </div>
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />

                                <div className="grid gap-4 md:grid-cols-2">
                                    <FormField
                                        control={form.control}
                                        name="state"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel className="text-slate-700">
                                                    State/Province <span className="text-red-500">*</span>
                                                </FormLabel>
                                                <FormControl>
                                                    <div className="relative">
                                                        <Input
                                                            placeholder="Enter state name..."
                                                            className="border-slate-300"
                                                            value={stateSearch}
                                                            onChange={(e) => {
                                                                setStateSearch(e.target.value);
                                                                field.onChange(e.target.value);
                                                                setShowStateSuggestions(true);
                                                                setFocusedStateIndex(-1);
                                                                // Reset city when state changes
                                                                setCitySearch("");
                                                                form.setValue("city", "");
                                                                setSelectedStateCode(null);
                                                            }}
                                                            onKeyDown={(e) => {
                                                                if (!showStateSuggestions || filteredStates.length === 0) return;

                                                                if (e.key === "ArrowDown") {
                                                                    e.preventDefault();
                                                                    setFocusedStateIndex(prev =>
                                                                        prev < filteredStates.length - 1 ? prev + 1 : prev
                                                                    );
                                                                } else if (e.key === "ArrowUp") {
                                                                    e.preventDefault();
                                                                    setFocusedStateIndex(prev => prev > 0 ? prev - 1 : -1);
                                                                } else if (e.key === "Enter" && focusedStateIndex >= 0) {
                                                                    e.preventDefault();
                                                                    const state = filteredStates[focusedStateIndex];
                                                                    setStateSearch(state.name);
                                                                    field.onChange(state.name);
                                                                    setSelectedStateCode(state.isoCode);
                                                                    setShowStateSuggestions(false);
                                                                    setFocusedStateIndex(-1);
                                                                } else if (e.key === "Escape") {
                                                                    setShowStateSuggestions(false);
                                                                    setFocusedStateIndex(-1);
                                                                }
                                                            }}
                                                            onFocus={() => {
                                                                setShowStateSuggestions(true);
                                                                setFocusedStateIndex(-1);
                                                            }}
                                                            onBlur={() => setTimeout(() => setShowStateSuggestions(false), 200)}
                                                            disabled={!selectedCountryCode}
                                                        />
                                                        {showStateSuggestions && filteredStates.length > 0 && (
                                                            <div className="absolute z-50 w-full mt-1 bg-white border border-slate-300 rounded-md shadow-lg max-h-60 overflow-auto">
                                                                {filteredStates.map((state, index) => (
                                                                    <div
                                                                        key={state.isoCode}
                                                                        className={`px-3 py-2 cursor-pointer text-sm ${index === focusedStateIndex
                                                                            ? 'bg-violet-100'
                                                                            : 'hover:bg-slate-100'
                                                                            }`}
                                                                        onMouseDown={(e) => {
                                                                            e.preventDefault();
                                                                            setStateSearch(state.name);
                                                                            field.onChange(state.name);
                                                                            setSelectedStateCode(state.isoCode);
                                                                            setShowStateSuggestions(false);
                                                                        }}
                                                                        onMouseEnter={() => setFocusedStateIndex(index)}
                                                                    >
                                                                        {state.name}
                                                                    </div>
                                                                ))}
                                                            </div>
                                                        )}
                                                    </div>
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                    <FormField
                                        control={form.control}
                                        name="city"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel className="text-slate-700">
                                                    City <span className="text-red-500">*</span>
                                                </FormLabel>
                                                <FormControl>
                                                    <div className="relative">
                                                        <Input
                                                            placeholder="Enter city name..."
                                                            className="border-slate-300"
                                                            value={citySearch}
                                                            onChange={(e) => {
                                                                setCitySearch(e.target.value);
                                                                field.onChange(e.target.value);
                                                                setShowCitySuggestions(true);
                                                                setFocusedCityIndex(-1);
                                                            }}
                                                            onKeyDown={(e) => {
                                                                if (!showCitySuggestions || filteredCities.length === 0) return;

                                                                if (e.key === "ArrowDown") {
                                                                    e.preventDefault();
                                                                    setFocusedCityIndex(prev =>
                                                                        prev < filteredCities.length - 1 ? prev + 1 : prev
                                                                    );
                                                                } else if (e.key === "ArrowUp") {
                                                                    e.preventDefault();
                                                                    setFocusedCityIndex(prev => prev > 0 ? prev - 1 : -1);
                                                                } else if (e.key === "Enter" && focusedCityIndex >= 0) {
                                                                    e.preventDefault();
                                                                    const city = filteredCities[focusedCityIndex];
                                                                    setCitySearch(city.name);
                                                                    field.onChange(city.name);
                                                                    setShowCitySuggestions(false);
                                                                    setFocusedCityIndex(-1);
                                                                } else if (e.key === "Escape") {
                                                                    setShowCitySuggestions(false);
                                                                    setFocusedCityIndex(-1);
                                                                }
                                                            }}
                                                            onFocus={() => {
                                                                setShowCitySuggestions(true);
                                                                setFocusedCityIndex(-1);
                                                            }}
                                                            onBlur={() => setTimeout(() => setShowCitySuggestions(false), 200)}
                                                            disabled={!selectedCountryCode || !selectedStateCode}
                                                        />
                                                        {showCitySuggestions && filteredCities.length > 0 && (
                                                            <div className="absolute z-50 w-full mt-1 bg-white border border-slate-300 rounded-md shadow-lg max-h-60 overflow-auto">
                                                                {filteredCities.map((city, index) => (
                                                                    <div
                                                                        key={city.name}
                                                                        className={`px-3 py-2 cursor-pointer text-sm ${index === focusedCityIndex
                                                                            ? 'bg-violet-100'
                                                                            : 'hover:bg-slate-100'
                                                                            }`}
                                                                        onMouseDown={(e) => {
                                                                            e.preventDefault();
                                                                            setCitySearch(city.name);
                                                                            field.onChange(city.name);
                                                                            setShowCitySuggestions(false);
                                                                        }}
                                                                        onMouseEnter={() => setFocusedCityIndex(index)}
                                                                    >
                                                                        {city.name}
                                                                    </div>
                                                                ))}
                                                            </div>
                                                        )}
                                                    </div>
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                </div>

                                <FormField
                                    control={form.control}
                                    name="address_line_1"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel className="text-slate-700">
                                                Street Address <span className="text-red-500">*</span>
                                            </FormLabel>
                                            <FormControl>
                                                <Input
                                                    placeholder="123 Main Street, Apt 4B"
                                                    className="border-slate-300"
                                                    {...field}
                                                />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />

                                <FormField
                                    control={form.control}
                                    name="zip_code"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel className="text-slate-700">
                                                Postal Code <span className="text-red-500">*</span>
                                            </FormLabel>
                                            <FormControl>
                                                <Input
                                                    placeholder="94105"
                                                    className="border-slate-300"
                                                    {...field}
                                                />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                            </div>

                            {/* Action Buttons */}
                            <div className="flex flex-col gap-3 pt-4 sm:flex-row sm:justify-between">
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => router.push("/billing")}
                                    className="border-slate-300"
                                >
                                    <ArrowLeft className="mr-2 h-4 w-4" />
                                    Back to Plans
                                </Button>
                                <Button
                                    onClick={form.handleSubmit(handleSubmitProfile)}
                                    disabled={submitting}
                                    className="bg-violet-600 hover:bg-violet-700"
                                >
                                    {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                    {existingProfile ? "Update Billing Profile" : "Save Billing Profile"}
                                    <ArrowRight className="ml-2 h-4 w-4" />
                                </Button>
                            </div>
                        </div>
                    </Form>
                </CardContent>
            </Card>
        </div>
    );
}
