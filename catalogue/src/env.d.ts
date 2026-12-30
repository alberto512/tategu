/// <reference types="astro/client" />

declare module '*.css';

declare namespace App {
    interface Locals {
        /** The only example that is drawn. Without it, all of them. */
        example?: string;
    }
}
