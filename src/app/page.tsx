"use client";
import { AnchorProvider, Program } from "@project-serum/anchor";
import { set } from "@project-serum/anchor/dist/cjs/utils/features";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import { PublicKey, SystemProgram } from "@solana/web3.js";
import { useEffect, useState } from "react";

const PROGRAM_ID = new PublicKey(
  "3FFk6bGm8NcEV9rth8wsYrfq9fPJoCywoDUhVo552kxc"
);

const IDL = {
  version: "0.1.0",
  name: "notes_dapp",
  instructions: [
    {
      name: "createNotes",
      accounts: [
        { name: "note", isMut: true, isSigner: false },
        { name: "author", isMut: true, isSigner: true },
        { name: "systemProgram", isMut: false, isSigner: false },
      ],
      args: [
        { name: "title", type: "string" },
        { name: "content", type: "string" },
      ],
    },
    {
      name: "updateNotes",
      accounts: [
        { name: "note", isMut: true, isSigner: false },
        { name: "author", isMut: false, isSigner: true },
      ],
      args: [{ name: "content", type: "string" }],
    },
    {
      name: "deleteNotes",
      accounts: [
        { name: "note", isMut: true, isSigner: false },
        { name: "author", isMut: true, isSigner: true },
      ],
      args: [],
    },
  ],
  accounts: [
    {
      name: "Note",
      type: {
        kind: "struct",
        fields: [
          { name: "author", type: "publicKey" },
          { name: "title", type: "string" },
          { name: "content", type: "string" },
          { name: "createdAt", type: "i64" },
          { name: "lastUpdated", type: "i64" },
        ],
      },
    },
  ],
  errors: [
    {
      code: 6000,
      name: "TitleTooLong",
      msg: "Title Cannot be longer than 100 chars",
    },
    {
      code: 6001,
      name: "ContentTooLong",
      msg: "Content Cannot be longer than 1000 chars",
    },
    { code: 6002, name: "TitleEmpty", msg: "Title Cannot be empty" },
    { code: 6003, name: "ContentEmpty", msg: "Conetent Cannot be empty" },
    { code: 6004, name: "Unauthorized", msg: "Unauthorized" },
  ],
};

export default function Home() {
  const { connection } = useConnection();
  const wallet = useWallet();

  /* eslint-disable @typescript-eslint/no-explicit-any */
  const [notes, setNotes] = useState<any[]>([]);
  const [loadingNotes, setLoadingNotes] = useState(false);
  const [creating, setCreating] = useState(false);
  const [updating, setUpdating] = useState<{ [key: string]: boolean }>({});
  const [deleting, setDeleting] = useState<{ [key: string]: boolean }>({});

  const [msg, setMsg] = useState("");
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");

  const [editContent, setEditContent] = useState("");
  const [editNote, setEditNote] = useState<any>(null);

  const getProgram = () => {
    if (!wallet.publicKey || !wallet.signAllTransactions) return null;
    const provider = new AnchorProvider(connection, wallet as any, {});
    return new Program(IDL as any, PROGRAM_ID, provider);
  };

  const getNoteAddress = async (title: string) => {
    if (!wallet.publicKey || !wallet.signAllTransactions) return null;
    const [noteAddress] = PublicKey.findProgramAddressSync(
      [Buffer.from("note"), wallet.publicKey.toBuffer(), Buffer.from(title)],
      PROGRAM_ID
    );
    return noteAddress;
  };

  const loadNotes = async () => {
    if (!wallet.publicKey) return;
    setLoadingNotes(true);
    try {
      const program = getProgram();
      if (!program) return;
      const notes = await program.account.note.all([
        {
          memcmp: {
            offset: 8,
            bytes: wallet.publicKey.toBase58(),
          },
        },
      ]);
      setNotes(notes);
      setMsg("");
    } catch (error) {
      console.log("Error loading notes:", error);
      setMsg("Error loading notes");
    }
    setLoadingNotes(false);
  };

  const createNote = async () => {
    if (!title.trim() || !content.trim()) {
      setMsg("Title or Content cannot be empty");
      return;
    }
    if (title.length > 100 || content.length > 1000) {
      setMsg("Title/Content too long");
      return;
    }
    setCreating(true);
    try {
      const program = getProgram();
      if (!program) return;
      const noteAddress = await getNoteAddress(title);
      if (!noteAddress) return;

      await program.methods
        .createNotes(title, content)
        .accounts({
          note: noteAddress,
          author: wallet.publicKey,
          systemProgram: SystemProgram.programId,
        })
        .rpc();

      setMsg("Note created successfully");
      setTitle("");
      setContent("");
      await loadNotes();
    } catch (error) {
      console.log("Error creating note:", error);
      setMsg("Error creating note");
    }
    setCreating(false);
  };

  const updateNotes = async (note: any) => {
    const key = note.publicKey.toBase58();
    setUpdating((prev) => ({ ...prev, [key]: true }));

    try {
      const program = getProgram();
      if (!program) return;
      const noteAddress = await getNoteAddress(note.account.title);
      if (!noteAddress) return;

      await program.methods
        .updateNotes(editContent)
        .accounts({
          note: noteAddress,
          author: wallet.publicKey,
        })
        .rpc();

      setMsg("Note updated successfully");
      setEditContent("");
      setEditNote(null);
      await loadNotes();
    } catch (error) {
      console.log("Error updating note:", error);
      setMsg("Error updating note");
    }
    setUpdating((prev) => ({ ...prev, [key]: false }));
  };

  const deleteNote = async (note: any) => {
    const key = note.publicKey.toBase58();
    setDeleting((prev) => ({ ...prev, [key]: true }));

    try {
      const program = getProgram();
      if (!program) return;
      const noteAddress = await getNoteAddress(note.account.title);
      if (!noteAddress) return;

      await program.methods
        .deleteNotes()
        .accounts({
          note: noteAddress,
          author: wallet.publicKey,
        })
        .rpc();

      setMsg("Note deleted successfully");
      await loadNotes();
    } catch (error) {
      console.log("Error deleting note:", error);
      setMsg("Error deleting note");
    }
    setDeleting((prev) => ({ ...prev, [key]: false }));
  };

  useEffect(() => {
    if (wallet.connected) {
      loadNotes();
    }
  }, [wallet.connected]);

  if (!wallet.connected) {
    return (
      <div className="text-gray-700">
        Please connect your wallet to continue.
      </div>
    );
  }

  return (
    <div className="text-gray-700">
      <div className="mb-6">
        <h2 className="text-2xl">Create New Note</h2>
        <div className="mb-4">
          <label className="text-sm block font-medium">
            {" "}
            Title ({title.length}/100)
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="border-2 border-gray-300 rounded-lg p-2 w-full"
          />
        </div>
        <div className="mb-4">
          <label className="text-sm block font-medium">
            {" "}
            Content ({content.length}/1000){" "}
          </label>
          <textarea
            className="border-2 border-gray-300 rounded-lg p-2 w-full"
            value={content}
            onChange={(e) => setContent(e.target.value)}
          />
        </div>
        <button
          onClick={createNote}
          disabled={creating || !title.trim() || !content.trim()}
          className="cursor-pointer w-full bg-amber-600 rounded-lg text-white p-2.5 disabled:bg-amber-500"
        >
          {creating ? "Creating Note..." : "Create Note"}
        </button>
      </div>

      <div>
        <h2 className="text-2xl mb-6">Your Notes</h2>
        {loadingNotes ? (
          <div>Loading notes...</div>
        ) : (
          notes.map((note: any) => {
            const key = note.publicKey.toBase58();
            return (
              <div
                key={key}
                className="mb-6 border-2 border-gray-400 rounded-lg p-2"
              >
                <h3 className="text-xl font-bold">{note.account.title}</h3>
                <p>{note.account.content}</p>
                <div className="text-sm text-gray-500 ">
                  Created At:{" "}
                  {new Date(note.account.createdAt.toNumber()).toLocaleString()}
                </div>
                <div className="text-sm text-gray-500 ">
                  Last Updated:{" "}
                  {new Date(
                    note.account.lastUpdated.toNumber()
                  ).toLocaleString()}
                </div>

                {editNote?.publicKey?.toBase58() === key && (
                  <div>
                    <textarea
                      value={editContent}
                      onChange={(e) => setEditContent(e.target.value)}
                      className="border-2 border-gray-300 rounded-lg p-2 w-full"
                    />
                    <button
                      onClick={() => updateNotes(note)}
                      className="p-2 bg-blue-400 rounded-lg text-white cursor-pointer"
                      disabled={updating[key]}
                    >
                      {updating[key] ? "Updating..." : "Confirm Update"}
                    </button>
                  </div>
                )}

                <div className="flex gap-4 mt-6">
                  <button
                    onClick={() => {
                      if (editNote?.publicKey?.toBase58() === key) {
                        setEditNote(null);
                      } else {
                        setEditNote(note);
                        setEditContent(note.account.content);
                      }
                    }}
                    className="p-2 bg-green-400 rounded-lg text-white cursor-pointer"
                  >
                    {editNote?.publicKey?.toBase58() === key
                      ? "Cancel"
                      : "Edit"}
                  </button>
                  <button
                    className="p-2 bg-red-400 rounded-lg text-white"
                    disabled={deleting[key]}
                    onClick={() => deleteNote(note)}
                  >
                    {deleting[key] ? "Deleting..." : "Delete"}
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
