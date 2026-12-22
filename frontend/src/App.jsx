import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import Landing from './pages/Landing';
import Login from './pages/Login';
import Signup from './pages/Signup';
import Home from './pages/Home';
import Matches from './pages/Matches';
import MatchCentre from './pages/MatchCentre';
import Predictions from './pages/Predictions';
import Leaderboard from './pages/Leaderboard';
import FanZone from './pages/FanZone';
import AskAI from './pages/AskAI';
import Profile from './pages/Profile';
import Settings from './pages/Settings';
import { ProtectedRoute } from './components/ProtectedRoute';
import AppShell from './components/layout/AppShell';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<Login />} />
      <Route path="/signup" element={<Signup />} />

      <Route element={<ProtectedRoute><AppShell /></ProtectedRoute>}>
        <Route path="/home" element={<Home />} />
        <Route path="/matches" element={<Matches />} />
        <Route path="/match/:id" element={<MatchCentre />} />
        <Route path="/predictions" element={<Predictions />} />
        <Route path="/leaderboard" element={<Leaderboard />} />
        <Route path="/fan-zone" element={<FanZone />} />
        <Route path="/ask-ai" element={<AskAI />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/settings" element={<Settings />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
