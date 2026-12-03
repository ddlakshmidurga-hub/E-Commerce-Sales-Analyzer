"""Plotly Express and Graph Objects visualization helpers for Streamlit."""

from __future__ import annotations

import pandas as pd
import plotly.express as px
import plotly.graph_objects as go

NAVY = "#1F4E79"
AMBER = "#C55A11"
STEEL = "#2E75B6"
PALETTE = [NAVY, AMBER, STEEL, "#0F766E", "#64748B", "#B45309"]


def fig_monthly_trend(monthly_df: pd.DataFrame) -> go.Figure:
    fig = px.line(
        monthly_df,
        x="Month",
        y="Revenue",
        markers=True,
        title="Monthly Sales Revenue Trend",
        color_discrete_sequence=[NAVY],
    )
    fig.update_layout(plot_bgcolor="#FFFFFF", paper_bgcolor="#FFFFFF", yaxis_title="Revenue (Rs.)")
    return fig


def fig_bar(df: pd.DataFrame, x: str, y: str, title: str, orientation: str = "v", color: str = NAVY) -> go.Figure:
    fig = px.bar(
        df,
        x=x,
        y=y,
        orientation=orientation,
        title=title,
        color_discrete_sequence=[color],
    )
    fig.update_layout(plot_bgcolor="#FFFFFF", paper_bgcolor="#FFFFFF")
    return fig


def fig_donut(df: pd.DataFrame, names: str, values: str, title: str) -> go.Figure:
    fig = px.pie(
        df,
        names=names,
        values=values,
        hole=0.52,
        title=title,
        color_discrete_sequence=PALETTE,
    )
    fig.update_layout(paper_bgcolor="#FFFFFF")
    return fig
