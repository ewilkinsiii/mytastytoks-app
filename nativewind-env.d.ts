/// <reference types="nativewind/types" />

// TypeScript 5.9 checks side-effect imports, and Metro resolves `*.css`
// through NativeWind rather than the TS module graph.
declare module '*.css';
