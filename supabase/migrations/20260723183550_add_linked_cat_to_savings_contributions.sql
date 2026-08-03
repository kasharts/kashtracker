alter table public.savings_contributions
  add column linked_cat text;

comment on column public.savings_contributions.linked_cat is
  'Category key this contribution is tied to. For a deposit (amount > 0) this is an income category key the money was drawn from. For a withdrawal (amount < 0) this is an expense category key the money is earmarked for.';;
