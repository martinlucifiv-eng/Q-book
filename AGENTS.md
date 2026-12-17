<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->
- Roles live in the user_roles table (admin/provider/customer); the first account ever created becomes the sole admin via a signup trigger, and providers are granted only through the become_provider() function — never trust client-side role flags.
- The emails floxinite@gmail.com and martinlucifiv@gmail.com are always granted the admin role automatically by triggers on auth.users (fire on signup and on email confirmation, only when the email is confirmed).
