import { Suspense } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { requireProfile } from "@/lib/auth";
import RecipeGenerator from "./RecipeGenerator";

export const metadata = {
  title: "AI-рецепты — CaspiFish",
};

export default async function RecipesPage() {
  await requireProfile("buyer");

  return (
    <div className="mx-auto max-w-3xl space-y-6 animate-fade-in-up">
      <Link
        href="/dashboard/buyer"
        className="flex w-fit items-center gap-2 text-sm text-white/50 transition hover:text-white/80"
      >
        <ArrowLeft className="h-4 w-4" />
        К витрине
      </Link>

      <div>
        <h1 className="text-3xl font-bold">AI-рецепты 👨‍🍳</h1>
        <p className="mt-1 text-white/50">
          Выберите рыбу — шеф-повар Gemini предложит три блюда: на каждый день,
          по-каспийски и для гостей
        </p>
      </div>

      <Suspense fallback={null}>
        <RecipeGenerator />
      </Suspense>
    </div>
  );
}
