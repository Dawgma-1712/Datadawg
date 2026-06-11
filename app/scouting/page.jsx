"use client";

import { useState, useEffect } from 'react';
import { db } from '../firebaseConfig';
import { collection, collectionGroup, getDocs, query, where, doc, getDoc } from "firebase/firestore";

export default function ScoutingSystem() {
  const [activeTab, setActiveTab] = useState("search"); 
  const [viewMode, setViewMode] = useState("matches");

  const [dataTree, setDataTree] = useState({});
  const [tournaments, setTournaments] = useState([]);
  const [selectedTournament, setSelectedTournament] = useState(null);
  const [selectedTeam, setSelectedTeam] = useState(null);
  const [browseLoading, setBrowseLoading] = useState(true);

  const [tourneyCalcs, setTourneyCalcs] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [searchStatus, setSearchStatus] = useState("");

  const theme = {
    maroon: '#800000',
    white: '#ffffff',
    lightGray: '#f4f4f4',
    black: '#000000' 
  };

  // 1. Build the Data Tree for Browsing
  useEffect(() => {
    const fetchAllData = async () => {
      setBrowseLoading(true);
      try {
        const matchSnapshot = await getDocs(collectionGroup(db, "matches"));
        const tree = {};
        matchSnapshot.forEach((doc) => {
          const parts = doc.ref.path.split('/');
          if (parts[0] === "tournaments" && parts.length >= 6) {
            const tID = parts[1];
            const teamID = parts[3];
            if (!tree[tID]) tree[tID] = {};
            if (!tree[tID][teamID]) tree[tID][teamID] = [];
            tree[tID][teamID].push({ id: doc.id, ...doc.data(), tourneyName: tID, teamName: teamID });
          }
        });
        setDataTree(tree);
        setTournaments(Object.keys(tree).sort());
      } catch (err) { console.error(err); } finally { setBrowseLoading(false); }
    };
    fetchAllData();
  }, []);

  // 2. Cross-Tournament Search Logic
  const handleSearch = async (e) => {
    e.preventDefault();
    if (!searchTerm.trim()) return;
    setSearchStatus("Searching all tournaments...");
    
    try {
      // Instead of a root collection, we search the 'matches' group across ALL tournaments
      const matchGroup = collectionGroup(db, "matches");
      const matchSnapshot = await getDocs(matchGroup);
      
      const results = [];
      matchSnapshot.forEach((doc) => {
        const pathParts = doc.ref.path.split('/');
        const teamInPath = pathParts[3]; // e.g., "Team_1712"
        
        // Filter by the Team ID provided in search
        if (teamInPath.includes(searchTerm.trim())) {
          results.push({
            id: doc.id,
            tournament: pathParts[1],
            team: teamInPath,
            ...doc.data()
          });
        }
      });

      setSearchResults(results);
      setSearchStatus(results.length > 0 ? `Found ${results.length} matches across all tournaments.` : "No matches found for that team.");
    } catch (error) {
      console.error(error);
      setSearchStatus("Error performing cross-tournament search.");
    }
  };

  const navBtnStyle = (active) => ({
    padding: '12px 24px',
    cursor: 'pointer',
    backgroundColor: active ? theme.white : theme.maroon,
    color: active ? theme.maroon : theme.white,
    border: `2px solid ${theme.white}`,
    borderRadius: '4px',
    fontWeight: 'bold'
  });

  const cellStyle = { padding: '12px', border: '1px solid #ddd', color: theme.black, textAlign: 'left' };
  const headerStyle = { padding: '12px', border: '1px solid #ddd', backgroundColor: theme.maroon, color: theme.white, textAlign: 'left' };

  return (
    <div style={{ backgroundColor: theme.white, minHeight: '100vh', color: theme.black }}>
      
      {/* SCOUTING HEADER */}
      <div style={{ backgroundColor: theme.maroon, color: theme.white, padding: '50px 20px', textAlign: 'center' }}>
        <h1 style={{ fontSize: '4rem', margin: 0, fontWeight: '900', letterSpacing: '2px' }}>SCOUTING</h1>
        <p style={{ fontSize: '1.2rem' }}>Lower Merion Data Management System</p>
      </div>

      {/* STICKY TABS */}
      <div style={{ backgroundColor: theme.maroon, padding: '15px', display: 'flex', justifyContent: 'center', gap: '15px', position: 'sticky', top: 0, zIndex: 10 }}>
        <button onClick={() => setActiveTab("browse")} style={navBtnStyle(activeTab === "browse")}>Browse</button>
        <button onClick={() => setActiveTab("calculations")} style={navBtnStyle(activeTab === "calculations")}>Tournament Calcs</button>
        <button onClick={() => setActiveTab("search")} style={navBtnStyle(activeTab === "search")}>Search Scans</button>
      </div>

      <div style={{ display: 'flex', minHeight: '60vh' }}>
        
        {/* LEFT COLUMN: TOURNAMENTS (Always visible for context) */}
        <div style={{ width: '260px', borderRight: '1px solid #ddd', padding: '20px', backgroundColor: theme.lightGray }}>
          <h3 style={{ color: theme.maroon, borderBottom: `2px solid ${theme.maroon}` }}>Events</h3>
          {tournaments.map(t => (
            <div key={t} onClick={() => { setSelectedTournament(t); setSelectedTeam(null); setActiveTab("browse"); }} 
                 style={{ 
                   padding: '12px', margin: '8px 0', cursor: 'pointer', borderRadius: '4px', fontWeight: 'bold',
                   backgroundColor: selectedTournament === t ? theme.maroon : '#fff',
                   color: selectedTournament === t ? theme.white : theme.black,
                   boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
                 }}>
              {t}
            </div>
          ))}
        </div>

        {/* CONTENT AREA */}
        <div style={{ flex: 1, padding: '40px' }}>
          
          {/* SEARCH ACROSS ALL TOURNAMENTS */}
          {activeTab === "search" && (
            <div>
              <h2 style={{ color: theme.maroon }}>Global Team Search</h2>
              <p style={{ color: '#666' }}>Searching all match data within the <strong>tournaments</strong> collection.</p>
              
              <form onSubmit={handleSearch} style={{ display: 'flex', gap: '10px', margin: '20px 0' }}>
                <input 
                  type="text" 
                  value={searchTerm} 
                  onChange={(e) => setSearchTerm(e.target.value)} 
                  placeholder="Enter Team ID (e.g., 1712)"
                  style={{ padding: '12px', width: '300px', border: '2px solid #ccc', borderRadius: '4px', color: theme.black }} 
                />
                <button type="submit" style={{ ...navBtnStyle(false), border: `1px solid ${theme.maroon}` }}>Search All Events</button>
              </form>

              <p style={{ fontWeight: 'bold', color: theme.maroon }}>{searchStatus}</p>

              {searchResults.length > 0 && (
                <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: '20px' }}>
                  <thead>
                    <tr>
                      <th style={headerStyle}>Tournament</th>
                      <th style={headerStyle}>Team</th>
                      <th style={headerStyle}>Match ID</th>
                      <th style={headerStyle}>Auto PPG</th>
                      <th style={headerStyle}>Climb</th>
                      <th style={headerStyle}>Fuel</th>
                    </tr>
                  </thead>
                  <tbody>
                    {searchResults.map((m, idx) => (
                      <tr key={idx} style={{ borderBottom: '1px solid #eee' }}>
                        <td style={cellStyle}>{m.tournament}</td>
                        <td style={cellStyle}>{m.team}</td>
                        <td style={cellStyle}>{m.id}</td>
                        <td style={{ ...cellStyle, fontWeight: 'bold' }}>{m.calculatedData?.autoPPG || 0}</td>
                        <td style={cellStyle}>{m.calculatedData?.climb || 0}</td>
                        <td style={cellStyle}>{m.calculatedData?.fuel || 0}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}

          {/* BROWSE TAB LOGIC (DRILL DOWN) */}
          {/* BROWSE TAB LOGIC */}
{activeTab === "browse" && (
  <div style={{ display: 'flex', gap: '30px', width: '100%' }}>
    
    {/* MIDDLE COLUMN: TEAMS LIST */}
    <div style={{ width: '240px', flexShrink: 0, borderRight: '1px solid #eee', paddingRight: '15px' }}>
      <h3 style={{ color: theme.maroon, borderBottom: `2px solid ${theme.maroon}`, paddingBottom: '10px' }}>
        Teams in {selectedTournament || '...'}
      </h3>
      {selectedTournament ? (
        Object.keys(dataTree[selectedTournament] || {}).sort().length > 0 ? (
          Object.keys(dataTree[selectedTournament]).sort().map(team => (
            <div key={team} onClick={() => { setSelectedTeam(team); setViewMode("matches"); }}
                 style={{ 
                   padding: '12px', margin: '8px 0', cursor: 'pointer', borderRadius: '4px',
                   backgroundColor: selectedTeam === team ? theme.maroon : '#fff',
                   color: selectedTeam === team ? theme.white : theme.black,
                   boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
                   fontWeight: 'bold',
                   transition: '0.2s'
                 }}>
              {team.replace("Team_", "Team ")}
            </div>
          ))
        ) : <p style={{ color: '#999' }}>No data found for this event.</p>
      ) : <p style={{ fontStyle: 'italic', color: '#666' }}>Select a tournament from the sidebar.</p>}
    </div>

    {/* RIGHT COLUMN: EXCEL-STYLE MATCH TABLE */}
    <div style={{ flex: 1, overflowX: 'auto', backgroundColor: '#fff', borderRadius: '8px' }}>
      {selectedTeam ? (
        <div style={{ padding: '5px' }}>
          <h3 style={{ color: theme.maroon }}>{selectedTeam} Data Log</h3>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '11px', minWidth: '1300px', border: '1px solid #ddd' }}>
            <thead>
              {/* CATEGORY ROW */}
              <tr style={{ backgroundColor: theme.lightGray, textAlign: 'center' }}>
                <th style={{ ...headerStyle, borderBottom: 'none' }} colSpan="2">Event Info</th>
                <th style={{ ...headerStyle, borderBottom: 'none' }} colSpan="3">Auto</th>
                <th style={{ ...headerStyle, borderBottom: 'none' }} colSpan="3">Defense</th>
                <th style={{ ...headerStyle, borderBottom: 'none' }} colSpan="1">Teleop</th>
                <th style={{ ...headerStyle, borderBottom: 'none' }} colSpan="3">Endgame</th>
                <th style={{ ...headerStyle, borderBottom: 'none' }} colSpan="5">Additional Info</th>
              </tr>
              {/* LABEL ROW */}
              <tr style={{ backgroundColor: theme.maroon, color: theme.white }}>
                <th style={headerStyle}>Team #</th>
                <th style={headerStyle}>Match #</th> {/* Actual Match # */}
                <th style={headerStyle}>Match #</th> {/* Auto Match # */}
                <th style={headerStyle}>Climb</th>
                <th style={headerStyle}>Fuel</th>
                <th style={headerStyle}>Play Defense</th>
                <th style={headerStyle}>Was Defended</th>
                <th style={headerStyle}>Passed</th>
                <th style={headerStyle}>Fuel</th>
                <th style={headerStyle}>L1</th>
                <th style={headerStyle}>L2</th>
                <th style={headerStyle}>L3</th>
                <th style={headerStyle}>Penalty</th>
                <th style={headerStyle}>Dead Bot</th>
                <th style={headerStyle}>Alliance</th>
                <th style={headerStyle}>Additional Notes</th>
                <th style={headerStyle}>Scout Name</th>
              </tr>
              {/* TYPE ROW */}
              <tr style={{ backgroundColor: '#f0f0f0', color: '#666', fontSize: '9px' }}>
                <th style={headerStyle}>Int</th>
                <th style={headerStyle}>Int</th>
                <th style={headerStyle}>Int</th>
                <th style={headerStyle}>Boolean</th>
                <th style={headerStyle}>Int</th>
                <th style={headerStyle}>Boolean</th>
                <th style={headerStyle}>Boolean</th>
                <th style={headerStyle}>Boolean</th>
                <th style={headerStyle}>Int</th>
                <th style={headerStyle}>Boolean</th>
                <th style={headerStyle}>Boolean</th>
                <th style={headerStyle}>Boolean</th>
                <th style={headerStyle}>Boolean</th>
                <th style={headerStyle}>Boolean</th>
                <th style={headerStyle}>Boolean</th>
                <th style={headerStyle}>String</th>
                <th style={headerStyle}>String</th>
              </tr>
            </thead>
            <tbody>
              {dataTree[selectedTournament][selectedTeam].map((m, idx) => (
                <tr key={idx} style={{ borderBottom: '1px solid #eee' }}>
                  <td style={cellStyle}>{m.metadata?.teamNumber || m.teamName.split('_')[1]}</td>
                  <td style={{ ...cellStyle, backgroundColor: '#fffbe6' }}>{m.metadata?.matchNumber || m.id}</td>
                  <td style={cellStyle}>{m.auto?.matchNumber || m.metadata?.matchNumber || m.id}</td>
                  <td style={cellStyle}>{m.auto?.autoClimb ? "1" : "0"}</td>
                  <td style={cellStyle}>{m.auto?.fuel || 0}</td>
                  <td style={cellStyle}>{m.defense?.playDefense ? "1" : "0"}</td>
                  <td style={cellStyle}>{m.defense?.wasDefended ? "1" : "0"}</td>
                  <td style={cellStyle}>{m.defense?.passed ? "1" : "0"}</td>
                  <td style={cellStyle}>{m.teleop?.fuel || 0}</td>
                  <td style={cellStyle}>{m.endgame?.l1 ? "1" : "0"}</td>
                  <td style={cellStyle}>{m.endgame?.l2 ? "1" : "0"}</td>
                  <td style={cellStyle}>{m.endgame?.l3 ? "1" : "0"}</td>
                  <td style={cellStyle}>{m.additionalInfo?.penalty ? "1" : "0"}</td>
                  <td style={cellStyle}>{m.additionalInfo?.deadBot ? "1" : "0"}</td>
                  <td style={cellStyle}>{m.additionalInfo?.alliance ? "1" : "0"}</td>
                  <td style={{ ...cellStyle, fontStyle: 'italic', minWidth: '150px' }}>{m.additionalInfo?.notes || "-"}</td>
                  <td style={cellStyle}>{m.metadata?.scoutName || "Unknown"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div style={{ textAlign: 'center', padding: '100px', color: '#999' }}>
          <h3>Select a team to view detailed match data</h3>
        </div>
      )}
    </div>
  </div>
)}
          
          {/* TOURNAMENT CALCULATIONS TAB */}
          {activeTab === "calculations" && (
            <div>
              <h2 style={{ color: theme.maroon }}>Tournament-Wide Results</h2>
              <p style={{ color: theme.black }}>Currently viewing results for: <strong>{selectedTournament || "None Selected"}</strong></p>
              {/* Calculation rendering logic here */}
            </div>
          )}

        </div>
      </div>
    </div>
  );
}