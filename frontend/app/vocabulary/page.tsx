"use client";

import React, { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Pencil, Plus, Search, Trash2, Check, X } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { PageHeader } from "@/components/layout/PageHeader";
import { hatsuneApi } from "@/lib/api";
import type { VocabularyItem } from "@/types/api";

const CATEGORIES = [
  "Basic communication",
  "Emergency",
  "Needs",
  "Emotions",
  "Questions",
  "Daily activities",
];

export default function VocabularyPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("ALL");

  // Add form state
  const [newWord, setNewWord] = useState("");
  const [newCategory, setNewCategory] = useState(CATEGORIES[0]);
  const [newPhrase, setNewPhrase] = useState("");
  const [newHindi, setNewHindi] = useState("");
  const [newMarathi, setNewMarathi] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Edit state
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editPhrase, setEditPhrase] = useState("");
  const [editCategory, setEditCategory] = useState(CATEGORIES[0]);

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["vocabulary"],
    queryFn: hatsuneApi.getVocabulary,
  });

  const createMutation = useMutation({
    mutationFn: () =>
      hatsuneApi.createVocabulary({
        word: newWord.trim().toUpperCase(),
        category: newCategory,
        preferred_phrase: newPhrase.trim() || undefined,
        hindi_text: newHindi.trim() || undefined,
        marathi_text: newMarathi.trim() || undefined,
      }),
    onSuccess: () => {
      setNewWord("");
      setNewPhrase("");
      setNewHindi("");
      setNewMarathi("");
      setErrorMsg(null);
      queryClient.invalidateQueries({ queryKey: ["vocabulary"] });
    },
    onError: (err) =>
      setErrorMsg(err instanceof Error ? err.message : "Failed to add word"),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id }: { id: number }) =>
      hatsuneApi.updateVocabulary(id, {
        category: editCategory,
        preferred_phrase: editPhrase,
      }),
    onSuccess: () => {
      setEditingId(null);
      setErrorMsg(null);
      queryClient.invalidateQueries({ queryKey: ["vocabulary"] });
    },
    onError: (err) =>
      setErrorMsg(err instanceof Error ? err.message : "Failed to update word"),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => hatsuneApi.deleteVocabulary(id),
    onSuccess: () => {
      setErrorMsg(null);
      queryClient.invalidateQueries({ queryKey: ["vocabulary"] });
    },
    onError: (err) =>
      setErrorMsg(err instanceof Error ? err.message : "Failed to delete word"),
  });

  const filteredItems = useMemo(() => {
    const items = data?.items ?? [];
    return items.filter((item) => {
      const matchesSearch =
        !search.trim() ||
        item.word.toLowerCase().includes(search.toLowerCase()) ||
        (item.preferred_phrase ?? "")
          .toLowerCase()
          .includes(search.toLowerCase());
      const matchesCat =
        categoryFilter === "ALL" || item.category === categoryFilter;
      return matchesSearch && matchesCat;
    });
  }, [data, search, categoryFilter]);

  const startEdit = (item: VocabularyItem) => {
    setEditingId(item.id);
    setEditCategory(item.category);
    setEditPhrase(item.preferred_phrase ?? "");
  };

  const handleDelete = (item: VocabularyItem) => {
    if (window.confirm(`Delete vocabulary word "${item.word}"?`)) {
      deleteMutation.mutate(item.id);
    }
  };

  return (
    <AppShell>
      <PageHeader
        eyebrow="Lexicon & Multilingual Mapping"
        title="Vocabulary Management"
        description="Manage target articulation classes, communication categories, preferred phrases, and Hindi/Marathi equivalents."
        badge={`${data?.items?.length ?? 0} Classes`}
      />

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Add New Word */}
        <div className="lg:col-span-4 neuro-panel p-5 space-y-3 h-fit">
          <h2 className="text-sm font-semibold text-neuro-white">
            Add Vocabulary Word
          </h2>
          {errorMsg && <p className="text-xs text-neuro-orange">{errorMsg}</p>}
          <input
            type="text"
            value={newWord}
            onChange={(e) => setNewWord(e.target.value)}
            placeholder="Word (e.g., THANK_YOU)"
            className="w-full rounded-md border border-white/15 bg-navy-900 px-3 py-2 text-xs text-neuro-white"
          />
          <select
            value={newCategory}
            onChange={(e) => setNewCategory(e.target.value)}
            className="w-full rounded-md border border-white/15 bg-navy-900 px-3 py-2 text-xs text-neuro-white"
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <input
            type="text"
            value={newPhrase}
            onChange={(e) => setNewPhrase(e.target.value)}
            placeholder="Preferred English phrase"
            className="w-full rounded-md border border-white/15 bg-navy-900 px-3 py-2 text-xs text-neuro-white"
          />
          <input
            type="text"
            value={newHindi}
            onChange={(e) => setNewHindi(e.target.value)}
            placeholder="Hindi equivalent (optional)"
            className="w-full rounded-md border border-white/15 bg-navy-900 px-3 py-2 text-xs text-neuro-white"
          />
          <input
            type="text"
            value={newMarathi}
            onChange={(e) => setNewMarathi(e.target.value)}
            placeholder="Marathi equivalent (optional)"
            className="w-full rounded-md border border-white/15 bg-navy-900 px-3 py-2 text-xs text-neuro-white"
          />
          <button
            type="button"
            onClick={() => createMutation.mutate()}
            disabled={!newWord.trim() || createMutation.isPending}
            className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-cyan-400 px-4 py-2.5 text-xs font-semibold text-navy-950 hover:bg-cyan-500 disabled:opacity-50"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add Vocabulary Class</span>
          </button>
        </div>

        {/* Search + Table */}
        <div className="lg:col-span-8 space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-neuro-muted" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search words or phrases..."
                className="w-full rounded-md border border-white/15 bg-navy-900 pl-9 pr-3 py-2 text-xs text-neuro-white"
              />
            </div>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="rounded-md border border-white/15 bg-navy-900 px-3 py-2 text-xs text-neuro-white"
            >
              <option value="ALL">All Categories</option>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-3">
            {isLoading ? (
              <p className="text-xs text-neuro-muted">Loading vocabulary...</p>
            ) : isError ? (
              <div className="neuro-panel p-8 text-center text-xs text-neuro-orange">
                {error instanceof Error ? error.message : "Failed to load vocabulary."}
              </div>
            ) : filteredItems.length === 0 ? (
              <div className="neuro-panel p-8 text-center text-xs text-neuro-muted">
                No vocabulary items match your filter.
              </div>
            ) : (
              filteredItems.map((item) => (
                <div key={item.id} className="neuro-panel p-4 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="text-sm font-semibold text-neuro-white">
                        {item.word}
                      </span>
                      <span className="rounded bg-navy-800 px-2 py-0.5 text-[11px] font-mono text-cyan-400">
                        {item.category}
                      </span>
                      <span className="text-[11px] font-mono text-neuro-muted">
                        {item.sample_count} samples ·{" "}
                        {item.calibrated ? "Calibrated" : "Needs Calibration"}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      {editingId === item.id ? (
                        <>
                          <button
                            type="button"
                            onClick={() =>
                              updateMutation.mutate({ id: item.id })
                            }
                            disabled={updateMutation.isPending}
                            className="text-cyan-400 hover:text-cyan-300 disabled:opacity-50"
                            aria-label="Save edit"
                          >
                            <Check className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="text-neuro-muted hover:text-neuro-white"
                            aria-label="Cancel edit"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => startEdit(item)}
                            className="text-neuro-muted hover:text-cyan-400"
                            aria-label={`Edit ${item.word}`}
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(item)}
                            disabled={deleteMutation.isPending}
                            className="text-neuro-muted hover:text-neuro-orange disabled:opacity-50"
                            aria-label={`Delete ${item.word}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  {editingId === item.id ? (
                    <div className="grid gap-2 pt-2 sm:grid-cols-2">
                      <select
                        value={editCategory}
                        onChange={(e) => setEditCategory(e.target.value)}
                        className="rounded border border-white/15 bg-navy-900 px-2.5 py-1.5 text-xs text-neuro-white"
                      >
                        {CATEGORIES.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                      <input
                        type="text"
                        value={editPhrase}
                        onChange={(e) => setEditPhrase(e.target.value)}
                        className="rounded border border-white/15 bg-navy-900 px-2.5 py-1.5 text-xs text-neuro-white"
                      />
                    </div>
                  ) : (
                    <div className="text-xs text-neuro-muted space-y-0.5">
                      {item.preferred_phrase && (
                        <p>EN: {item.preferred_phrase}</p>
                      )}
                      {item.hindi_text && <p>HI: {item.hindi_text}</p>}
                      {item.marathi_text && <p>MR: {item.marathi_text}</p>}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
