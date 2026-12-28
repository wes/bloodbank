<script lang="ts">
	import { page } from '$app/state';
</script>

<svelte:head>
	<title>{page.status} · bloodbank</title>
</svelte:head>

<div class="results">
	<div class="wrap err-wrap">
		<h1 class="code">{page.status}</h1>
		<p class="msg">
			{#if page.status === 404}
				nothing here. the package may not be indexed yet — the index refreshes on a schedule.
			{:else}
				{page.error?.message ?? 'something went wrong.'}
			{/if}
		</p>
		<p><a class="back" href="/">← back to the index</a></p>
	</div>
</div>

<style>
	.err-wrap {
		padding: 60px 0;
	}
	.code {
		font-family: var(--wordmark);
		font-size: 96px;
		color: var(--red);
		margin: 0 0 8px;
		letter-spacing: 0.02em;
	}
	.msg {
		color: var(--text-dim);
		max-width: 480px;
	}
	.back {
		color: var(--red-hot);
		font-size: 13px;
		letter-spacing: 0.05em;
	}
	.back:hover {
		text-decoration: underline;
	}
</style>
