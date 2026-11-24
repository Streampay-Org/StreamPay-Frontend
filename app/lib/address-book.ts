"use client";

import { useEffect, useState } from "react";

export interface RequiredMemo {
  type: "text" | "id" | "hash";
  value: string;
}

export interface Contact {
  id: string;
  label: string;
  /** Resolved Stellar account ID (G…) */
  address: string;
  /** Original federation address when the user entered one (user*domain.com) */
  federationAddress?: string;
  memo?: string;
  requiredMemo?: RequiredMemo;
  createdAt: string;
}

const CONTACTS_KEY = "streampay_contacts";
const CONTACTS_CHANGED_EVENT = "streampay_contacts_changed";

export function loadContacts(fallbackContacts: Contact[] = []): Contact[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(CONTACTS_KEY);
    if (raw === null) {
      return process.env.NODE_ENV !== "test" ? fallbackContacts : [];
    }

    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as Contact[]) : [];
  } catch {
    return [];
  }
}

export function saveContacts(contacts: Contact[]): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(CONTACTS_KEY, JSON.stringify(contacts));
  window.dispatchEvent(new Event(CONTACTS_CHANGED_EVENT));
}

export function findContactByAddress(
  address: string,
  contacts: Contact[] = loadContacts(),
): Contact | undefined {
  const normalizedAddress = address.trim().toLowerCase();
  if (!normalizedAddress) return undefined;
  return contacts.find(
    (contact) =>
      typeof contact?.address === "string" &&
      contact.address.trim().toLowerCase() === normalizedAddress,
  );
}

export function useAddressBook(): Contact[] {
  const [contacts, setContacts] = useState<Contact[]>([]);

  useEffect(() => {
    const refresh = () => setContacts(loadContacts());
    const handleStorage = (event: StorageEvent) => {
      if (event.key === null || event.key === CONTACTS_KEY) refresh();
    };

    refresh();
    window.addEventListener("storage", handleStorage);
    window.addEventListener(CONTACTS_CHANGED_EVENT, refresh);
    return () => {
      window.removeEventListener("storage", handleStorage);
      window.removeEventListener(CONTACTS_CHANGED_EVENT, refresh);
    };
  }, []);

  return contacts;
}
