import { AnchorProvider, Program } from "@project-serum/anchor";
import { set } from "@project-serum/anchor/dist/cjs/utils/features";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import { PublicKey, SystemProgram } from "@solana/web3.js";
import { useState } from "react";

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
  const [notes, setNotes] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState("");
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");

  const [editTitle, setEditTitle] = useState("");
  const [editContent, setEditContent] = useState("");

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
    setLoading(true);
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

    setLoading(false);
  };

  const createNote = async () => {
    if (!title.trim() || !content.trim()) {
      setMsg("Title or Content cannot be empty");
      return;
    }

    if (title.length > 100) {
      setMsg("Title cannot be longer than 100 characters");
      return;
    }

    if (content.length > 1000) {
      setMsg("Content cannot be longer than 1000 characters");
      return;
    }
    setLoading(true);
    try {
      const program = getProgram();
      if (!program) return;
      const noteAddress = await getNoteAddress(title);
      if (!noteAddress) return;

      await program.methods
        .createNote(title, content)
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
    setLoading(false);
  };

  const updateNotes = async (note: any) => {
    if (!editContent.trim()) {
      setMsg("Content cannot be empty");
      return;
    }

    if (editContent.length > 1000) {
      setMsg("Content cannot be longer than 1000 characters");
      return;
    }
    setLoading(true);
    try {
      const program = getProgram();
      if (!program) return;

      const noteAddress = await getNoteAddress(note.account.title);
      if (!noteAddress) return;

      await program.methods
        .updateNote(editContent)
        .accounts({
          author: wallet.publicKey,
          systemProgram: SystemProgram.programId,
        })
        .rpc();

      setMsg("Note updated successfully");
      setEditTitle("");
      setEditContent("");
      await loadNotes();
    } catch (error) {
      console.log("Error updating note:", error);
      setMsg("Error updating note");
    }
    setLoading(false);
  };

  return <div>Notes App</div>;
}
