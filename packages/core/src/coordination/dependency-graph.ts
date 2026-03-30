export interface ArtifactNode {
  id: string;
  type: string;
  producer: string;
  dependencies: string[];
  status: "pending" | "approved" | "rejected";
  payload?: Record<string, unknown>;
}

export class DependencyGraph {
  private nodes = new Map<string, ArtifactNode>();
  private edges: [string, string][] = [];

  addArtifact(artifact: ArtifactNode): void {
    this.nodes.set(artifact.id, artifact);
    for (const depId of artifact.dependencies) {
      this.edges.push([depId, artifact.id]);
    }
  }

  getCentrality(agentId: string): number {
    const agentArtifacts = Array.from(this.nodes.values()).filter(
      (n) => n.producer === agentId,
    );

    let centrality = 0;
    for (const artifact of agentArtifacts) {
      centrality += this.edges.filter(
        ([from, to]) => from === artifact.id || to === artifact.id,
      ).length;
    }
    return centrality;
  }

  getNodes(): ArtifactNode[] {
    return Array.from(this.nodes.values());
  }

  getEdges(): [string, string][] {
    return this.edges;
  }
}
