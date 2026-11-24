/**
 * @jest-environment jsdom
 */

import { act, renderHook } from "@testing-library/react";
import {
  findContactByAddress,
  loadContacts,
  saveContacts,
  useAddressBook,
  type Contact,
} from "./address-book";

const firstContact: Contact = {
  id: "first",
  label: "First label",
  address: "GABC",
  createdAt: "2026-01-01T00:00:00.000Z",
};

describe("address book", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("loads saved contacts and safely handles blocked or invalid storage", () => {
    saveContacts([firstContact]);
    expect(loadContacts()).toEqual([firstContact]);

    jest.spyOn(window.localStorage, "getItem").mockImplementation(() => {
      throw new DOMException("Storage blocked", "SecurityError");
    });
    expect(loadContacts()).toEqual([]);
    jest.restoreAllMocks();

    window.localStorage.setItem("streampay_contacts", "{invalid");
    expect(loadContacts()).toEqual([]);
  });

  it("finds the first matching resolved address without case sensitivity", () => {
    const federationContact = {
      ...firstContact,
      federationAddress: "alice*example.com",
    };
    const duplicate = { ...firstContact, id: "second", label: "Second label" };

    expect(findContactByAddress("gabc", [federationContact, duplicate])).toBe(
      federationContact,
    );
    expect(findContactByAddress("missing", [firstContact])).toBeUndefined();
  });

  it("refreshes mounted views on storage changes and same-tab saves", () => {
    const { result } = renderHook(() => useAddressBook());
    expect(result.current).toEqual([]);

    act(() => {
      window.localStorage.setItem(
        "streampay_contacts",
        JSON.stringify([firstContact]),
      );
      window.dispatchEvent(
        new StorageEvent("storage", { key: "streampay_contacts" }),
      );
    });
    expect(result.current).toEqual([firstContact]);

    act(() => saveContacts([]));
    expect(result.current).toEqual([]);
  });
});
