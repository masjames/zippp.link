import { RichText } from "@/lib/rich-text";
import type { T } from "@/lib/t";

/** What the personal-finance app does, in the landing's existing style. Copy lives in spec/wording.txt. */
export default function PersonalFeatures({ t }: { t: T }) {
    const answers = ["stand", "coming", "next"] as const;
    const own = ["sheet", "drive", "leave"] as const;
    const capture = ["expense", "receipt", "statement"] as const;
    return (
        <div className="flex flex-col gap-14">
            <div>
                <h2 className="max-w-[36ch] break-words font-head text-3xl font-extrabold tracking-tight sm:text-4xl">
                    <RichText text={t("landing.answers.title")} />
                </h2>
                <div className="mt-8 grid gap-4 sm:grid-cols-3">
                    {answers.map((key) => (
                        <div key={key} className="rounded-panel bg-card p-5">
                            <h3 className="font-head text-xl font-extrabold tracking-tight">{t(`landing.answers.${key}.title`)}</h3>
                            <p className="mt-2 leading-relaxed text-muted">{t(`landing.answers.${key}.body`)}</p>
                        </div>
                    ))}
                </div>
            </div>
            <div className="grid gap-10 lg:grid-cols-2">
                <div>
                    <h2 className="font-head text-2xl font-extrabold tracking-tight sm:text-3xl">{t("landing.own.title")}</h2>
                    <ul className="mt-5 flex flex-col gap-3">
                        {own.map((key) => <li key={key} className="leading-relaxed text-muted">{t(`landing.own.${key}`)}</li>)}
                    </ul>
                </div>
                <div>
                    <h2 className="font-head text-2xl font-extrabold tracking-tight sm:text-3xl">{t("landing.capture.title")}</h2>
                    <ul className="mt-5 flex flex-col gap-3">
                        {capture.map((key) => <li key={key} className="leading-relaxed text-muted">{t(`landing.capture.${key}`)}</li>)}
                    </ul>
                </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
                {(["reminders", "space"] as const).map((key) => (
                    <div key={key} className="rounded-panel bg-card p-5">
                        <h3 className="font-head text-xl font-extrabold tracking-tight">{t(`landing.${key}.title`)}</h3>
                        <p className="mt-2 leading-relaxed text-muted">{t(`landing.${key}.body`)}</p>
                    </div>
                ))}
            </div>
        </div>
    );
}
