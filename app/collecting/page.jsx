"use client";

import { useState, useEffect, useRef } from 'react';
import { db } from '../firebaseConfig';
import { 
  collection, 
  doc, 
  setDoc, // Use setDoc instead of addDoc
  getDoc, 
  serverTimestamp, 
  query, 
  where, 
  getDocs 
} from "firebase/firestore";

// 1. DEFINE STYLES HERE (Outside the function)
const tableHeaderStyle = {
  padding: '12px 8px',
  fontSize: '14px',
  fontWeight: '600',
  color: '#333',
  borderRight: '1px solid #ddd'
};

const tableCellStyle = {
  padding: '10px 8px',
  fontSize: '13px',
  color: '#555',
  borderRight: '1px solid #eee',
  whiteSpace: 'nowrap'
};

export default function Page() {
  const [dataList, setDataList] = useState([]);
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState("Ready to scan...");
  const inputRef = useRef(null);

  // Hook 1: Fetch initial data
  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const docRef = doc(db, "scans", "1712_68_Mason_20260129T214459");
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          setDataList([{ id: docSnap.id, ...docSnap.data() }]);
        }
      } catch (error) {
        console.error("FIREBASE ERROR:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  // Hook 2: Scanner focus logic
  useEffect(() => {
    const focusInput = () => inputRef.current?.focus();
    focusInput();
    window.addEventListener("click", focusInput);
    return () => window.removeEventListener("click", focusInput);
  }, []);

  // 2. NOW THE EARLY RETURN IS SAFE
  if (loading) {
    return <p style={{ padding: '20px' }}>Loading data...</p>;
  }

const handleScan = async (e) => {
  // 1. COMPLETELY stop the browser from trying to process the input as a command
  if (e && e.preventDefault) e.preventDefault();
  if (e && e.stopPropagation) e.stopPropagation();

  // 2. Get the value safely from the input ref or the event
  const rawInput = inputRef.current?.value || (e.target ? e.target.value : "");
  
  // Force it to be a string and trim it
  const rawData = String(rawInput).trim();

  if (!rawData || rawData.length < 5) return;

  console.log("Processing Data String:", rawData);
  setStatus("Processing...");

  try {
    // Split the CSV string
    const parts = rawData.split(",");

    // Based on your error: 1111,300,90,0,19,0,0,1,73,0,1,0,0,0,0,,hhhh
    // Index 0: Tournament (1111)
    // Index 1: Team (300)
    // Index 2: Match (90)
    const tournamentId = "Tournament_" + (parts[0] || "Unknown"); 
    const teamId = "Team_" + (parts[1] || "0");
    const matchId = "Match_" + (parts[2] || "0");

    const safeNum = (val) => {
      const n = Number(val);
      return isNaN(n) ? 0 : n;
    };

    const finalData = {
      metadata: {
        tournament: parts[0],
        team: parts[1],
        match: parts[2],
        timestamp: serverTimestamp(),
      },
      auto: {
        climb: parts[3] === "1",
        fuel: safeNum(parts[4]),
      },
      teleop: {
        fuel: safeNum(parts[8]), // Adjusting index based on your 1111 string
      },
      additionalInfo: {
        notes: parts[16] || parts[15] || "", // Handles that double comma
      },
      calculatedData: {
        autoPPG: (parts[3] === "1" ? 15 : 0) + (safeNum(parts[4]) * 2),
      }
    };

    // Path: tournaments -> {1111} -> teams -> {300} -> matches -> {90}
    const matchDocRef = doc(db, "tournaments", tournamentId, "teams", teamId, "matches", matchId);
    
    await setDoc(matchDocRef, finalData);

    // Update the Table
    setDataList(prev => [{ 
      id: matchId, 
      "Match #": parts[2],
      Team: parts[1], 
      "Auto Climb": parts[3] === "1" ? "Yes" : "No",
      "Auto PPG": finalData.calculatedData.autoPPG,
      "Notes": parts[16] || parts[15] || "" 
    }, ...prev]);
    
    setStatus(`Saved Match ${parts[2]} for Team ${parts[1]}`);
    
    // CLEAR EVERYTHING to prevent the "Unexpected Token" repeat
    if (inputRef.current) inputRef.current.value = "";
    if (e.target && e.target.form) e.target.form.reset();

  } catch (error) {
    console.error("CRITICAL ERROR:", error);
    setStatus("Save Failed: Check Console");
  }
};


  return (
    <div className="container" style={{ padding: '20px', fontFamily: 'sans-serif' }}>
      <h1>Scout Data Collector</h1>
      <p><strong>Status:</strong> {status}</p>

      <form onSubmit={handleScan}>
        <input
  ref={inputRef}
  name="scannerInput"
  type="text"
  autoFocus
  autoComplete="off"
  onKeyDown={(e) => {
    if (e.key === 'Enter') {
      e.preventDefault(); // Stop the browser from "running" the input
      handleScan(e);
    }
  }}
  style={{ position: 'absolute', opacity: 0 }}
/>
      </form>

      <hr />

      {dataList.length > 0 ? (
        <div style={{ overflowX: 'auto', marginTop: '20px', border: '1px solid #ddd', borderRadius: '8px' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead>
              <tr style={{ backgroundColor: '#f4f4f4', borderBottom: '2px solid #ddd' }}>
                <th style={tableHeaderStyle}>Match #</th>
                <th style={tableHeaderStyle}>Team</th>
                <th style={tableHeaderStyle}>Auto Climb</th>
                <th style={tableHeaderStyle}>Auto PPG</th>
                <th style={tableHeaderStyle}>Avg PPG</th>
                <th style={tableHeaderStyle}>Notes</th>
              </tr>
            </thead>
            <tbody>
              {dataList.map((item) => (
                <tr key={item.id} style={{ borderBottom: '1px solid #eee' }}>
                  <td style={tableCellStyle}>{item["Match #"]}</td>
                  <td style={tableCellStyle}>{item.Team}</td>
                  <td style={tableCellStyle}>{item["Auto Climb"]}</td>
                  <td style={tableCellStyle}>{item["Auto PPG"]}</td>
                  <td style={tableCellStyle}>{item["Avg Auto PPG"]}</td>
                  <td style={{ ...tableCellStyle, whiteSpace: 'normal', minWidth: '200px' }}>
                    {item["Additional Notes"]}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p>No scans recorded yet. Start scanning!</p>
      )}
    </div>
  );
}