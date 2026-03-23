"use client";

import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { toast } from "sonner";

interface OcrScannerProps {
    onScanComplete: (result: { liters: number | null, totalCost: number | null }) => void;
}

export function OcrScanner({ onScanComplete }: OcrScannerProps) {
    const [isOpen, setIsOpen] = useState(false);
    const [isScanning, setIsScanning] = useState(false);
    const [progress, setProgress] = useState(0);
    const [status, setStatus] = useState("");
    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setIsOpen(true);
        setIsScanning(true);
        setProgress(0);
        setStatus("Inicjalizacja skanera...");

        try {
            const { createWorker } = await import("tesseract.js");

            const worker = await createWorker('pol', 1, {
                logger: (m: { status: string; progress: number }) => {
                    if (m.status === 'recognizing text') {
                        setProgress(Math.round(m.progress * 100));
                        setStatus(`Skanowanie paragonu (${Math.round(m.progress * 100)}%)...`);
                    } else {
                        setStatus("Przygotowywanie obrazu...");
                    }
                }
            });

            const { data: { text } } = await worker.recognize(file);
            await worker.terminate();

            console.log("OCR Result:", text);
            processText(text);
        } catch (error) {
            console.error("OCR Error:", error);
            toast.error("Błąd podczas skanowania paragonu.");
            setIsOpen(false);
        } finally {
            setIsScanning(false);
            if (fileInputRef.current) fileInputRef.current.value = "";
        }
    };

    const processText = (text: string) => {
        const lines = text.split('\n').map(l => l.trim().toLowerCase()).filter(l => l.length > 0);

        const cleanedText = text.replace(/,/g, '.').replace(/\s+/g, ' ');

        let foundLiters: number | null = null;
        let foundCost: number | null = null;

        const literRegexes = [
            /(\d+[\.,]\d{2})\s*(?:l|litr|dm3)/i,
            /ilo(?:ś|s)ć(?:\s*)(?:[:\*]?)\s*(\d+[\.,]\d{2})/i,
            /ilo(?:ś|s)c(?:\s*)(?:[:\*]?)\s*(\d+[\.,]\d{2})/i
        ];

        for (const regex of literRegexes) {
            const match = text.match(regex);
            if (match && match[1]) {
                const val = parseFloat(match[1].replace(',', '.'));
                if (!isNaN(val) && val > 0 && val < 200) {
                    foundLiters = val;
                    break;
                }
            }
        }

        const costRegexes = [
            /(?:suma|razem|do zapłaty|zapłacono)[^\d]*(\d+[\.,]\d{2})/i,
            /(\d+[\.,]\d{2})\s*pt[uv]/i,
            /kwota[^\d]*(\d+[\.,]\d{2})/i
        ];

        const allMoneyValues = [];
        const moneyRegex = /\b(\d+[\.,]\d{2})\b/g;
        let m;
        while ((m = moneyRegex.exec(text)) !== null) {
            const val = parseFloat(m[1].replace(',', '.'));
            if (val > 10 && val < 1000) {
                allMoneyValues.push(val);
            }
        }

        for (const regex of costRegexes) {
            const match = text.match(regex);
            if (match && match[1]) {
                const val = parseFloat(match[1].replace(',', '.'));
                if (!isNaN(val) && val > 0 && val < 1000) {
                    foundCost = val;
                    break;
                }
            }
        }

        if (!foundCost && allMoneyValues.length > 0) {
            foundCost = Math.max(...allMoneyValues);
        }

        if (foundLiters || foundCost) {
            toast.success(`Odczytano dane: ${foundLiters ? foundLiters + 'L' : ''} ${foundCost ? foundCost + 'zł' : ''}`);
            onScanComplete({ liters: foundLiters, totalCost: foundCost });
            setIsOpen(false);
        } else {
            toast.error("Nie udało się odnaleźć poprawnych danych na paragonie. Wprowadź je ręcznie.");
            setIsOpen(false);
        }
    };

    return (
        <>
            <input
                type="file"
                accept="image/*"
                capture="environment"
                className="hidden"
                ref={fileInputRef}
                onChange={handleFileChange}
            />

            <Button
                type="button"
                variant="outline"
                className="w-full flex items-center justify-center gap-2 border-emerald-500/30 text-emerald-500 hover:bg-emerald-500/10 hover:text-emerald-400"
                onClick={() => fileInputRef.current?.click()}
            >
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z" /><circle cx="12" cy="13" r="3" /></svg>
                Skanuj paragon (OCR)
            </Button>

            <Dialog open={isOpen} onOpenChange={(open) => { if (!isScanning) setIsOpen(open); }}>
                <DialogContent className="sm:max-w-md pointer-events-none">
                    <DialogHeader>
                        <DialogTitle>Analiza paragonu</DialogTitle>
                        <DialogDescription>
                            Sztuczna inteligencja odczytuje dane ze zdjęcia. To potrwa kilka sekund...
                        </DialogDescription>
                    </DialogHeader>

                    <div className="py-8 flex flex-col items-center justify-center gap-4">
                        <div className="relative w-16 h-16">
                            <svg className="animate-spin text-emerald-500 w-16 h-16" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                            </svg>
                        </div>
                        <div className="text-center space-y-1">
                            <p className="font-medium text-emerald-400">{progress}%</p>
                            <p className="text-sm text-muted-foreground">{status}</p>
                        </div>
                    </div>
                </DialogContent>
            </Dialog>
        </>
    );
}
