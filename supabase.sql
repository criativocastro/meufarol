create table if not exists public.questions (
  id uuid primary key default gen_random_uuid(),
  question_text text not null,
  option_a text not null,
  option_b text not null,
  option_c text not null,
  option_d text not null,
  correct_option char(1) not null check (correct_option in ('A','B','C','D')),
  difficulty int not null check (difficulty between 1 and 4),
  testament text not null check (testament in ('AT','NT','AMBOS')),
  bible_reference text,
  explanation text
);

create table if not exists public.leaderboard (
  id uuid primary key default gen_random_uuid(),
  player_name text not null,
  score int not null,
  questions_answered int not null,
  end_reason text not null check (end_reason in ('WIN','STOP','WRONG')),
  created_at timestamptz not null default now()
);

create table if not exists public.game_sessions (
  id uuid primary key default gen_random_uuid(),
  current_level int not null check (current_level between 1 and 16),
  used_question_ids uuid[] not null default '{}',
  lifelines_state jsonb not null default '{"urim":true,"congregation":true,"scholars":true,"skips":3}'
);
